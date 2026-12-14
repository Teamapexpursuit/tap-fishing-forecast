# Team Apex Pursuit — Scientific Forecast v2.0 Preview

**Branch:** `forecast-v2-science` (not the public deployment branch)  
**Original production:** `main`, unchanged while this work remains in the preview branch.  
**Status:** Development preview; browser-to-provider field verification and angler/outcome validation pending.

## Implemented changes

- Five consecutive **America/Chicago local dates**, starting today, with hourly information including overnight, using six UTC API forecast days to cover local-day boundaries.
- Experimental **0–100 environmental opportunity index** replacing the /10 presentation. It is **not** the percentage likelihood of a bite and **not scientifically calibrated**.
- Wind direction, air temperature, modeled sea-surface temperature, wave direction, modeled ocean current speed, all labeled as forecasts with important geographic limitations.
- Sunrise and sunset from Open-Meteo daily astronomical data replacing fixed clock-based dawn and dusk categories in the *existing experimental* shark/bull-red/black-drum heuristic.
- NOAA hourly astronomical tide-height predictions, plus separate NOAA official predicted high/low tide event times when available.
- Optional latest **observed** NOAA regional water level (separate from tide-height predictions and ocean current forecasts).
- Speckled trout and flounder in species selector **conditions only** with no invented bite scores or unsupported numerical weights.
- Source data completeness and lead-time labels; incomplete weather, marine and tide inputs produce unavailable scores instead of fabricated values.
- Updated mobile metric layout; automated 12-hour refresh while the page is active, with manual refresh.

## What the 0–100 number actually means

The existing algorithm still starts from a baseline of 65 and uses provisional weights for wind, gusts, rain probability, regional waves, tide-height change, sunrise/sunset periods and pressure trends for shark, bull redfish and black drum. Those weights are transparent in the `PROFILES` / `scoreHour` source and **have not been measured, trained, calibrated, or independently validated** against true catch per unit effort. The two-hour opportunities merely rank consecutive hours of this experimental index. Neither NOAA nor Open-Meteo issues species-specific bite scores.

**Do not publish this as the most accurate bite prediction.** Model-fidelity comparison against observed weather and marine conditions, historical out-of-sample fishing effort, and explicit field validation are required before predictive-accuracy claims.

## Scientific and geographic limitations

- NOAA tide-height station is a **regional proxy**, not a direct coastal tidal-current reading. Current speed and direction can differ significantly at jetties, passes, ship channels and sheltered shoreline.
- Open-Meteo modeled ocean current uses coarse regional ocean model cells; it is not the measured current at a fishing location and is unsuitable for navigation.
- Modeled regional sea-surface temperature may not equal water temperature at an inshore location.
- No fabricated measured salinity, currents or observed water temperatures where reliable station products are unavailable.
- These are model forecasts, not actual local observations; lead times increase uncertainty. The “input coverage” indicator is **not measured predictive accuracy**.
- Actual NWS marine alerts are **linked, not ingested into the current scoring formula**.
- Site must visibly display missing values and upstream fetch errors.

## Provider documentation

- Open-Meteo Weather: https://open-meteo.com/en/docs
- Open-Meteo Marine: https://open-meteo.com/en/docs/marine-weather-api
- NOAA CO-OPS API: https://api.tidesandcurrents.noaa.gov/api/dev/
- NWS Houston/Galveston: https://www.weather.gov/hgx/
- NWS Corpus Christi: https://www.weather.gov/crp/

The Open-Meteo Marine provider references include Copernicus/Météo-France ocean waves, currents and sea-surface temperature, NOAA NCEP wave models, ECMWF and DWD forecasts. See provider license/attribution terms before commercial use.

## Synthetic checks performed (December 14, 2026)

JavaScript parsed successfully and a standalone test harness invoked real `buildDays`, `apiUrls`, `scoreHour`, `observedLevel`, `dateKey` and associated functions, against synthetic time series. **12 / 12** assertions passed:

1. JavaScript parses.
2. Exactly five local dates appear.
3. Complete synthetic inputs yield numeric opportunity indices.
4. Scores are bounded 0–100.
5. Uncalibrated speckled trout shows no score.
6. Missing marine wave data shows no score.
7. UTC-to-Central calendar date rolls correctly.
8. NOAA high/low event endpoint is included.
9. NOAA last-observation endpoint is included.
10. Latest observed water-level values parse.
11. Sunrise/sunset calendar mapping is included.
12. Circular mean of 359° and 1° is north.

**Not yet tested:** actual remote provider responses for each location, browser CORS and uptime, 5-day NOAA station coverage, all station IDs, all phone/iPad layouts, forecast-versus-observation metrics, catch outcomes, user acceptance. These are explicit pre-publication gates.

## Live provider integration checks (December 14, 2026)

Using exact v2.0 `apiUrls` and data parsing, Texas City Dike / Galveston Pier 21 returned successfully from all five requested sources:

- Open-Meteo weather: **144 hourly entries** (6 UTC forecast days)
- Open-Meteo marine: **144 hourly entries** (6 UTC forecast days), including water temperature, wave direction and modeled ocean current fields.
- NOAA CO-OPS hourly predicted water level: **169 records** for the queried 168-hour period (inclusive endpoint).
- NOAA high/low tide prediction: **19** events.
- NOAA latest measured regional water level: successfully parsed.
- Integrated actual responses with v2.0 `buildDays`: 5 local calendar dates, all scheduled hourly intervals scored for the existing experimental shark heuristic during the check.

NOAA current-day hourly **prediction availability** was individually verified for all nine mapped station IDs: `8771450`, `8771341`, `8770971`, `8772471`, `8771972`, `8772985`, `8773146`, `8775237`, and `8775792`; all returned **25 hourly prediction rows** for the 24-hour range, including endpoint. This is an availability check **not a validation of local geographic accuracy**. The Rollover Pass historical station mapping requires additional geographic appropriateness review.

This was an API response/integration test, **not** a complete live browser/UI/CORS check or a measured score accuracy result. Actual values are specific to the December 14 request and should not be treated as archived forecasts or ongoing guarantees.

## Prior to publication

1. Verify real weather, marine and NOAA responses for the selected fishing sites; correct or remove unavailable tide stations and ocean-model fields. Perform browser and mobile integration tests.
2. Run automated tests and display missing/stale observations gracefully.
3. Evaluate NOAA vs Open-Meteo wind/wave accuracy against historical observed data, and validate fishing-index performance against catch **and no-catch** effort logs.
4. Ensure source attributions, terms of use and hazard disclaimers are acceptable.
5. Only after approval merge the change to `main` and verify the public GoDaddy-linked forecast.

## All-location provider audit — December 14, 2026
All 15 location selections returned 144 hourly weather rows and 144 marine rows; all six requested numeric fields in each response were populated. This verifies availability, not accuracy. Texas City Dike channel/beach share coordinates and model grids; Seawolf Park shares their marine grid (29.291664, -94.79166). North Padre and Bob Hall also share model grids. Regional marine cells must not be represented as site-specific surf or channel conditions. Local station suitability, browser tests, licensing and catch-effort validation remain open. No production merge.
