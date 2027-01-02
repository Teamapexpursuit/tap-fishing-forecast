
'use strict';
// Approximate publicly known fishing-area coordinates, NOT navigational waypoints.
const PLACES=[
['Texas City Dike · channel',29.37,-94.82,'8771262'],['Sea Wolf Park',29.34,-94.78,'8771450'],['Galveston jetties',29.34,-94.73,'8771341'],['Crystal Beach / Bolivar',29.46,-94.64,'8771341'],['Gilchrist',29.51,-94.48,'8770971'],['Rollover area',29.52,-94.51,'8770971'],['Surfside Beach',28.95,-95.29,'8772471'],['San Luis Pass',29.08,-95.12,'8771972'],['Sargent Beach',28.77,-95.61,'8772985'],['Matagorda Beach',28.60,-95.98,'8773146'],['Port Aransas',27.83,-97.06,'8775237'],['North Padre Island',27.57,-97.22,'8775792'],['Padre Island National Seashore',27.25,-97.34,'8775792'],['Bob Hall Pier area',27.58,-97.22,'8775792'],['Texas City Dike · beach',29.37,-94.82,'8771262'],
// Append only: numeric indices are also used by the NWS cache and API.
['Corpus Christi Bay',27.815,-97.39,'8775296'],['Packery Channel / jetties',27.62476,-97.21471,'8775792'],
['Port Mansfield · Laguna Madre',26.5576,-97.4257,'8778490'],['South Padre Island · surf',26.10672,-97.16369,'8779749'],['Isla Blanca Jetties',26.06667,-97.155,'8779749'],['Port Isabel · bay',26.0612,-97.2155,'8779770'],['Boca Chica Beach',26.00035,-97.1503,'8779749'],['Sylvan Beach Pier · La Porte',29.654,-95.008,'8770613'],['W.C. Britton Park · Baytown',29.714742,-94.994850,'8770613'],['Walter Umphrey State Park · Port Arthur',29.76389,-93.89361,'8770822'],['Goose Island State Park · Rockport',28.124499,-96.977644,'8774770']];
const PLACE_GROUPS=[['Upper Texas Coast',[0,14,22,23,1,2,3,4,5,24,7,6]],['Middle Texas Coast · Matagorda',[8,9]],['Middle Texas Coast · Coastal Bend',[25,10,15,16,13,11,12]],['Lower Texas Coast',[17,18,19,20,21]]];
const STATION_NAMES={'8771262':'Texas City, Galveston Bay','8771450':'Galveston Pier 21','8771341':'Galveston Bay Entrance, North Jetty','8770971':'Rollover Pass','8772471':'Freeport Harbor','8771972':'San Luis Pass','8772985':'Sargent','8773146':'Matagorda City','8775237':'Port Aransas','8775792':'Packery Channel','8775296':'USS Lexington, Corpus Christi Bay','8778490':'Port Mansfield','8779749':'South Padre Island, Brazos Santiago Pass','8779770':'Port Isabel','8770613':'Morgans Point, Barbours Cut','8770822':'Texas Point, Sabine Pass','8774770':'Rockport, Aransas Bay'};
const $=id=>document.getElementById(id);const REFRESH_MS=12*60*60*1000;const TZ='America/Chicago';
const DATE_FORMAT=new Intl.DateTimeFormat('en-US',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
function dateKey(s){const parts=DATE_FORMAT.formatToParts(new Date(s));const get=k=>parts.find(x=>x.type===k)?.value;return get('year')+'-'+get('month')+'-'+get('day')}
function hourLocal(s){return Number(new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',hourCycle:'h23'}).format(new Date(s)))}
function fmtTime(s){return new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).format(new Date(s))}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
function avg(a){return a.length?a.reduce((x,y)=>x+y,0)/a.length:null}
async function getJson(url){const c=new AbortController();const timeout=setTimeout(()=>c.abort(),13000);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(timeout)}}
function observationStation(p){return p[3]==='8771262'?'8771450':p[3]}
function apiUrls(p){
 const lat=p[1],lon=p[2],station=p[3],obs=observationStation(p);
 const base='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?';
 const begin=new Date(Date.now()-86400000).toISOString().slice(0,10).replaceAll('-','');
 const pred=base+'begin_date='+begin+'&range=168&station='+station+'&product=predictions&datum=MLLW&time_zone=gmt&units=english&application=Team_Apex_Pursuit&format=json';
 const obsUrl=(product,datum='')=>base+'date=latest&station='+obs+'&product='+product+datum+'&time_zone=gmt&units=english&application=Team_Apex_Pursuit&format=json';
 return {weather:`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation_probability,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl&daily=sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=UTC&forecast_days=6`,marine:`https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&hourly=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_period,swell_wave_direction,sea_surface_temperature,ocean_current_velocity,ocean_current_direction&length_unit=imperial&temperature_unit=fahrenheit&timezone=UTC&forecast_days=6`,points:'https://api.weather.gov/points/'+lat+','+lon,alerts:'https://api.weather.gov/alerts/active?point='+lat+','+lon,tide:pred+'&interval=h',highLow:pred+'&interval=hilo',observed:obsUrl('water_level','&datum=MLLW'),waterTemp:obsUrl('water_temperature'),pressure:obsUrl('air_pressure'),windObs:obsUrl('wind'),airObs:obsUrl('air_temperature')};
}
function intervalHours(v){
 const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(v||'');
 return m?(Number(m[1]||0)*24+Number(m[2]||0)+Number(m[3]||0)/60+Number(m[4]||0)/3600):0;
}
function unitValue(v,unit,type){
 if(typeof v!=='number'||!Number.isFinite(v))return null;
 const u=String(unit||'').split(':').at(-1);
 if(type==='temp')return u==='degC'?v*9/5+32:u==='degF'?v:null;
 if(type==='speed')return u==='km_h-1'?v/1.609344:u==='m_s-1'?v*2.236936:u==='mi_h-1'?v:u==='kn'?v*1.150779:null;
 if(type==='feet')return u==='m'?v*3.28084:u==='ft'?v:null;
 if(type==='percent')return u==='percent'?v:null;
 if(type==='dir')return u==='degree_(angle)'||u==='degree'?v:null;
 if(type==='seconds')return u==='s'?v:null;
 return null;
}
function gridAt(p,t,type){
 if(!p||!Array.isArray(p.values))return null;
 const match=p.values.find(v=>{const [a,d]=String(v.validTime).split('/');const start=Date.parse(a);return start<=t&&t<start+intervalHours(d)*3600000});
 return match?unitValue(match.value,p.uom,type):null;
}
function gridRows(json,now=Date.now()){
 const p=json?.properties;if(!p)return {weather:[],marine:[]};
 const weather=[],marine=[];const start=Math.floor(now/3600000)*3600000;
 for(let i=0;i<144;i++){
  const t=start+i*3600000,time=new Date(t).toISOString(),g=(n,type)=>gridAt(p[n],t,type);
  const w={time,temperature_2m:g('temperature','temp'),precipitation_probability:g('probabilityOfPrecipitation','percent'),wind_speed_10m:g('windSpeed','speed'),wind_direction_10m:g('windDirection','dir'),wind_gusts_10m:g('windGust','speed'),pressure_msl:null};
  const m={time,wave_height:g('waveHeight','feet'),wave_direction:g('waveDirection','dir'),wave_period:g('wavePeriod','seconds'),sea_surface_temperature:g('seaSurfaceTemperature','temp'),ocean_current_velocity:null};
  if(Object.entries(w).some(([k,v])=>k!=='time'&&Number.isFinite(v)))weather.push(w);
  if(Object.entries(m).some(([k,v])=>k!=='time'&&Number.isFinite(v)))marine.push(m);
 }
 return {weather,marine};
}
function hourlyRows(json){
 const periods=json?.properties?.periods;
 if(!Array.isArray(periods))return [];
 const dirs=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
 return periods.filter(p=>Number.isFinite(Date.parse(p.startTime))).map(p=>{
  const speed=/^(\d+(?:\.\d+)?) mph$/.exec(String(p.windSpeed||''));
  const idx=dirs.indexOf(p.windDirection);
  return {time:new Date(p.startTime).toISOString(),temperature_2m:typeof p.temperature==='number'?(p.temperatureUnit==='F'?p.temperature:p.temperatureUnit==='C'?p.temperature*9/5+32:null):null,precipitation_probability:typeof p.probabilityOfPrecipitation?.value==='number'?p.probabilityOfPrecipitation.value:null,wind_speed_10m:speed?Number(speed[1]):null,wind_direction_10m:idx>=0?idx*22.5:null,wind_gusts_10m:null,pressure_msl:null};
 }).filter(r=>Number.isFinite(Date.parse(r.time)));
}
// Accept only the official, location-matched cache with genuine, recent timestamps.
const CACHE_ROOT='https://raw.githubusercontent.com/Teamapexpursuit/tap-fishing-forecast/main/apex-weather-cache/';
function verifiedCache(data,place,now=Date.now()){
 if(!data||data.schema!==1||data.source!=='NWS'||data.latitude!==place[1]||data.longitude!==place[2])return null;
 const fetched=Date.parse(data.fetchedAt),issued=Date.parse(data.grid?.properties?.updateTime||data.hourly?.properties?.updated);
 if(!Number.isFinite(fetched)||fetched>now+300000||now-fetched>18*3600000||!Number.isFinite(issued)||issued>now+300000||now-issued>24*3600000)return null;
 const parsed=gridRows(data.grid,now),hourly=hourlyRows(data.hourly);
 if(![...parsed.weather,...hourly].some(r=>Number.isFinite(r.wind_speed_10m)))return null;
 return data;
}
let expectedStart=null,expectedByDay=new Map();
function expectedHours(key,now=Date.now()){
 const start=Math.floor(now/3600000)*3600000;
 if(expectedStart!==start){expectedStart=start;expectedByDay=new Map();for(let i=0;i<24*7;i++){const k=dateKey(start+i*3600000);expectedByDay.set(k,(expectedByDay.get(k)||0)+1);}}
 return expectedByDay.get(key)||0;
}
function windObservation(json,now=Date.now()){
 const num=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v))?Number(v):null;
 const r=(json?.data||[]).filter(x=>typeof x.t==='string'&&!String(x.f||'').split(',').some(f=>f.trim()==='1')).map(x=>({time:x.t.replace(' ','T')+'Z',speed:num(x.s),direction:num(x.d),gust:num(x.g)})).filter(x=>Number.isFinite(Date.parse(x.time))&&Number.isFinite(x.speed)&&x.speed>=0&&now-Date.parse(x.time)>=-60000&&now-Date.parse(x.time)<=3600000).sort((a,b)=>Date.parse(b.time)-Date.parse(a.time))[0];
 return r?{time:r.time,wind_speed_10m:r.speed*1.150779,wind_direction_10m:r.direction,wind_gusts_10m:r.gust===null?null:r.gust*1.150779}:null;
}
// A wind-and-tide-only observation index is not a daily score and is no longer published.
function mergeWeather(weather,tides){
 const byTime=new Map(tides.map(t=>[Date.parse(t.time),{time:t.time}]));
 weather.forEach(w=>byTime.set(Date.parse(w.time),w));
 return [...byTime.values()].filter(x=>Number.isFinite(Date.parse(x.time))).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
}
function observation(json){
 const rows=(json?.data||[]).filter(x=>typeof x.t==='string'&&String(x.v??'').trim()!=='').map(x=>({time:x.t.replace(' ','T')+'Z',value:Number(x.v)})).filter(x=>Number.isFinite(x.value)&&Number.isFinite(Date.parse(x.time)));
 return rows.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time))[0]??null;
}
function alertRows(json){return Array.isArray(json?.features)?json.features.filter(x=>x?.properties?.event).map(x=>({event:x.properties.event,headline:x.properties.headline||x.properties.event,expires:x.properties.expires,url:x.id})):null}
function indexRows(json,cols){
 if(!Array.isArray(json?.hourly?.time))return [];
 return json.hourly.time.map((t,i)=>({time:t+'Z',...Object.fromEntries(cols.map(c=>[c,Number.isFinite(json.hourly[c]?.[i])?json.hourly[c][i]:null]))})).filter(r=>Number.isFinite(Date.parse(r.time)));
}
function solarMap(json){const days=json?.daily??{},out={};(days.time||[]).forEach((k,i)=>{if(days.sunrise?.[i]&&days.sunset?.[i])out[k]={sunrise:days.sunrise[i]+'Z',sunset:days.sunset[i]+'Z'}});return out}
function observedLevel(json){const r=observation(json);return r?{time:r.time,height:r.value}:null}
function highLowRows(json){
 const rows=Array.isArray(json?.predictions)?json.predictions:[];
 const valid=rows.filter(x=>typeof x?.t==='string'&&String(x.v??'').trim()!=='').map(x=>({time:x.t.replace(' ','T')+'Z',height:Number(x.v),type:x.type})).filter(x=>Number.isFinite(Date.parse(x.time))&&Number.isFinite(x.height)&&(x.type==='H'||x.type==='L'));
 return [...new Map(valid.map(x=>[x.time+'|'+x.type,x])).values()].sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
}
function dailyTideCount(events){
 if(!Array.isArray(events)||!events.length)return null;
 const high=events.filter(x=>x.type==='H').length,low=events.filter(x=>x.type==='L').length;
 return high+low===events.length?{total:high+low,high,low}:null;
}
function tideRows(json){return (json?.predictions||[]).filter(x=>typeof x.t==='string'&&String(x.v??'').trim()!=='').map(x=>({time:x.t.replace(' ','T')+'Z',height:Number(x.v)})).filter(x=>Number.isFinite(x.height))}
function nearest(rows,t){if(!rows.length)return null;const ms=Date.parse(t);let best=null,dist=Infinity;for(const r of rows){const d=Math.abs(Date.parse(r.time)-ms);if(d<dist){best=r;dist=d}}return dist<=1800000?best:null}
// Species profiles are explicit, provisional heuristics; not empirically calibrated catch probabilities.
const MODEL_VERSION='3.0';
const PROFILES={
 shark:{label:'Sharks',windIdeal:12,windPenalty:.8,gustPenalty:.42,waveIdeal:3.0,wavePenalty:2.4,tideWeight:9,light:{dawn:5,dusk:7,night:5,day:0},pressureFall:2,pressureRise:0},
 redfish:{label:'Bull reds',windIdeal:15,windPenalty:.6,gustPenalty:.38,waveIdeal:2.2,wavePenalty:4.0,tideWeight:16,light:{dawn:10,dusk:11,night:2,day:0},pressureFall:1,pressureRise:2},
 drum:{label:'Black drum',windIdeal:10,windPenalty:1.25,gustPenalty:.8,waveIdeal:1.4,wavePenalty:5.2,tideWeight:19,light:{dawn:4,dusk:6,night:9,day:1},pressureFall:0,pressureRise:3},
 trout:{label:'Speckled trout',windIdeal:10,windPenalty:1.05,gustPenalty:.55,waveIdeal:1.5,wavePenalty:4.5,tideWeight:15,light:{dawn:8,dusk:9,night:3,day:2},pressureFall:1,pressureRise:1},
 flounder:{label:'Flounder',windIdeal:12,windPenalty:.85,gustPenalty:.5,waveIdeal:1.5,wavePenalty:4.2,tideWeight:18,light:{dawn:4,dusk:5,night:3,day:3},pressureFall:1,pressureRise:1},
 sheepshead:{label:'Sheepshead',windIdeal:9,windPenalty:1.15,gustPenalty:.65,waveIdeal:1.2,wavePenalty:5,tideWeight:13,light:{dawn:3,dusk:3,night:0,day:7},pressureFall:0,pressureRise:1},
 whiting:{label:'Whiting',windIdeal:12,windPenalty:.75,gustPenalty:.5,waveIdeal:2.2,wavePenalty:3.2,tideWeight:14,light:{dawn:5,dusk:5,night:2,day:4},pressureFall:0,pressureRise:1},
 jack:{label:'Jack crevalle',windIdeal:14,windPenalty:.75,gustPenalty:.5,waveIdeal:2.5,wavePenalty:3.1,tideWeight:16,light:{dawn:8,dusk:8,night:0,day:5},pressureFall:1,pressureRise:0}
};
function tideMotion(tides,time){
 const at=Date.parse(time);
 const before=nearest(tides,new Date(at-3600000).toISOString());
 const after=nearest(tides,new Date(at+3600000).toISOString());
 if(!before||!after)return null;
 const elapsed=(Date.parse(after.time)-Date.parse(before.time))/3600000;
 if(elapsed<=0)return null;
 const movement=(after.height-before.height)/elapsed;
 return {rate:Math.abs(movement),direction:movement>0.025?'incoming':movement<-.025?'outgoing':'slack'};
}
function scoreHour(w,m,motion,prev,target,solar){
 const p=PROFILES[target];if(!p)return null;
 // A numeric score requires usable weather, wave and regional tide inputs for this hour.
 const sky=solar?.[dateKey(w.time)],rise=Date.parse(sky?.sunrise),set=Date.parse(sky?.sunset);
 if(![w.wind_speed_10m,w.wind_gusts_10m,w.precipitation_probability,w.pressure_msl,m?.wave_height,prev?.pressure_msl,motion?.rate,rise,set].every(Number.isFinite)||w.wind_speed_10m<0||w.wind_gusts_10m<0||w.precipitation_probability<0||w.precipitation_probability>100||m.wave_height<0||motion.rate<0||set<=rise)return null;
 // Retain the legacy multi-factor formula for shared species. Temperature is displayed
 // separately until a local, empirically calibrated species response is available.
 let score=65;
 const wind=w.wind_speed_10m, gust=w.wind_gusts_10m, rain=w.precipitation_probability, wave=m?.wave_height;
 if(Number.isFinite(wind)){score-=Math.max(0,wind-p.windIdeal)*p.windPenalty;score+=Math.max(0,Math.min(wind,12)-4)*.25}
 if(Number.isFinite(gust))score-=Math.max(0,gust-18)*p.gustPenalty;
 if(Number.isFinite(rain))score-=Math.max(0,rain-25)*.19;
 if(Number.isFinite(wave)){
   score-=Math.max(0,wave-p.waveIdeal)*p.wavePenalty;
   if(target==='shark'&&wave>=1&&wave<=3.5)score+=3;
   if(target==='drum'&&wave<1.5)score+=5;
 }
 if(motion){score+=Math.min(motion.rate,0.5)*p.tideWeight*2; if(motion.rate<.035)score-=target==='drum'?10:7; if(target==='redfish'&&motion.direction==='incoming')score+=5; if(target==='drum'&&motion.direction==='outgoing')score+=3; if(target==='flounder'&&motion.direction==='outgoing')score+=3;}
 const dp=prev&&Number.isFinite(w.pressure_msl)&&Number.isFinite(prev.pressure_msl)?w.pressure_msl-prev.pressure_msl:null;
 if(dp!==null){score-=Math.min(Math.abs(dp)*1.7,6);if(dp<-.2)score+=p.pressureFall;if(dp>.2)score+=p.pressureRise;}
 const when=Date.parse(w.time),period=when>=rise-3600000&&when<rise+7200000?'dawn':when>=set-7200000&&when<set+3600000?'dusk':when<rise||when>=set?'night':'day';
 score+=p.light[period];
 return Math.round(clamp(score,0,100));
}
function buildDays(weather,marine,tides,target,solar,highLow=[]){
 const start=Math.floor(Date.now()/3600000)*3600000;
 const ws=weather.filter(x=>Date.parse(x.time)>=start);
 const keys=[...new Set(ws.map(x=>dateKey(x.time)))].slice(0,5);
 return keys.map(key=>{
  const hours=ws.filter(x=>dateKey(x.time)===key).map(w=>{
   const m=nearest(marine,w.time),t=nearest(tides,w.time);
   const prev=weather.find(x=>Date.parse(x.time)===Date.parse(w.time)-3600000);
   const motion=tideMotion(tides,w.time);
   return {...w,wave:m?.wave_height??null,period:m?.wave_period??null,swellHeight:m?.swell_wave_height??null,swellPeriod:m?.swell_wave_period??null,swellDir:m?.swell_wave_direction??null,tideHeight:t?.height??null,tideDirection:motion?.direction??null,waterTemp:m?.sea_surface_temperature??null,waveDir:m?.wave_direction??null,modeledCurrent:m?.ocean_current_velocity??null,score:scoreHour(w,m,motion,prev,target,solar)};
  });
  // Include every available hour, including overnight shark and drum sessions.
  const scored=hours.filter(h=>Number.isFinite(h.score));
  const candidates=hours.slice(0,-1).flatMap((h,i)=>{
   const next=hours[i+1];
   if(!Number.isFinite(h.score)||!Number.isFinite(next.score)||Date.parse(next.time)-Date.parse(h.time)!==3600000)return [];
   return [{...h,end:new Date(Date.parse(next.time)+3600000).toISOString(),score:avg([h.score,next.score])}];
  }).sort((a,b)=>b.score-a.score||Date.parse(a.time)-Date.parse(b.time));
  const best=[];
  for(const h of candidates){
   if(best.every(x=>Date.parse(h.end)<=Date.parse(x.time)||Date.parse(h.time)>=Date.parse(x.end)))best.push(h);
   if(best.length===2)break;
  }
  const peak=[...scored].sort((a,b)=>b.score-a.score||Date.parse(a.time)-Date.parse(b.time))[0]??null;
  const valid=hours.map(h=>h.tideHeight).filter(Number.isFinite);
  const expected=expectedHours(key);const score=expected>0&&scored.length>=Math.ceil(expected*.75)?avg(scored.map(h=>h.score)):null;const solarDay=solar?.[key]??null;const coverage=hours.length?scored.length/hours.length:0;const dataConfidence=coverage>=.9?'High input coverage':coverage>=.5?'Partial input coverage':'Low input coverage';const lead=Math.max(0,(Date.parse(key+'T12:00:00Z')-Date.now())/86400000);const horizon=lead>2.5?'Extended outlook':lead>1.5?'Short-term outlook':'Near-term outlook';
  return {key,hours,score,scoredHours:scored.length,expectedHours:expected,best:score===null?[]:best,peak:score===null?null:peak,solarDay,dataConfidence,horizon,highLow:highLow.filter(x=>dateKey(x.time)===key),
   wind:avg(hours.map(h=>h.wind_speed_10m).filter(Number.isFinite)),windDir:meanAngle(hours.map(h=>h.wind_direction_10m).filter(Number.isFinite)),airTemp:avg(hours.map(h=>h.temperature_2m).filter(Number.isFinite)),waterTemp:avg(hours.map(h=>h.waterTemp).filter(Number.isFinite)),waveDir:meanAngle(hours.map(h=>h.waveDir).filter(Number.isFinite)),modeledCurrent:avg(hours.map(h=>h.modeledCurrent).filter(Number.isFinite)),wavePeriod:avg(hours.map(h=>h.period).filter(Number.isFinite)),swellHeight:avg(hours.map(h=>h.swellHeight).filter(v=>Number.isFinite(v)&&v>=0)),swellPeriod:avg(hours.map(h=>h.swellPeriod).filter(v=>Number.isFinite(v)&&v>0)),swellDir:meanAngle(hours.filter(h=>Number.isFinite(h.swellHeight)&&h.swellHeight>0).map(h=>h.swellDir).filter(v=>Number.isFinite(v)&&v>=0&&v<=360)),
   gust:hours.some(h=>Number.isFinite(h.wind_gusts_10m))?Math.max(...hours.map(h=>h.wind_gusts_10m).filter(Number.isFinite)):null,
   rain:hours.some(h=>Number.isFinite(h.precipitation_probability))?Math.max(...hours.map(h=>h.precipitation_probability).filter(Number.isFinite)):null,
   wave:avg(hours.map(h=>h.wave).filter(Number.isFinite)),
   pressure:avg(hours.map(h=>h.pressure_msl).filter(Number.isFinite)),tideRange:valid,
   pressureTrend:hours.length>1&&Number.isFinite(hours[0].pressure_msl)&&Number.isFinite(hours.at(-1).pressure_msl)?hours.at(-1).pressure_msl-hours[0].pressure_msl:null};
 });
}
function scoreText(value){return Number.isFinite(value)?Math.round(value)+'/100':'Unavailable'}
function meanAngle(a){if(!a.length)return null;const s=a.reduce((v,x)=>v+Math.sin(x*Math.PI/180),0),c=a.reduce((v,x)=>v+Math.cos(x*Math.PI/180),0);return Math.hypot(s,c)<1e-8?null:(Math.atan2(s,c)*180/Math.PI+360)%360}
function compass(x){return Number.isFinite(x)?['N','NE','E','SE','S','SW','W','NW'][Math.round(x/45)%8]:'—'}
function fmtUnit(v,u,d=0){return Number.isFinite(v)?v.toFixed(d)+' '+u:'—'}
function moonAge(k){return ((Date.parse(k+"T12:00:00Z")-Date.UTC(2000,0,6,18,14))/86400000%29.530588853+29.530588853)%29.530588853}
function moonIllumination(k){return Math.round(50*(1-Math.cos(2*Math.PI*moonAge(k)/29.530588853)))}
function pressureInHg(hpa){return hpa/33.8638866667}
function trendLabel(hpaDelta){if(hpaDelta==null)return '—';const delta=pressureInHg(hpaDelta);return (delta>0.015?'↑ Rising':delta<-.015?'↓ Falling':'→ Steady')+' ('+(delta>=0?'+':'')+delta.toFixed(2)+' inHg)'}
function moonPhase(k){const age=moonAge(k);return age<1.85?"New moon":age<7.38?"Waxing crescent":age<9.23?"First quarter":age<14.77?"Waxing gibbous":age<16.61?"Full moon":age<22.15?"Waning gibbous":age<24?"Last quarter":"Waning crescent"}
function labelDay(k){return new Date(k+'T12:00:00-06:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric',timeZone:TZ})}


function compareWeather(primary,secondary,key){
 const b=new Map(secondary.map(w=>[Date.parse(w.time),w]));
 const pairs=primary.filter(w=>dateKey(w.time)===key).map(w=>[w,b.get(Date.parse(w.time))]).filter(([a,b])=>Number.isFinite(a.wind_speed_10m)&&Number.isFinite(b?.wind_speed_10m));
 const stats=field=>{const available=pairs.filter(([a,b])=>Number.isFinite(a[field])&&Number.isFinite(b[field]));return {n:available.length,primary:available.length?(field==='wind_speed_10m'?avg(available.map(x=>x[0][field])):Math.max(...available.map(x=>x[0][field]))):null,secondary:available.length?(field==='wind_speed_10m'?avg(available.map(x=>x[1][field])):Math.max(...available.map(x=>x[1][field]))):null}};
 return {wind:stats('wind_speed_10m'),gust:stats('wind_gusts_10m'),rain:stats('precipitation_probability')};
}
