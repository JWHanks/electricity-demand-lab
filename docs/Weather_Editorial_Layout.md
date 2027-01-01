# Normal Weather Study editorial layout

Approved layout based on the January 2027 mockup: introduction and key insights above the saved-data explorer. Research definitions, sources and limitations remain explicit.

- `normal-weather/index.html` is the accessible editorial landing page. Four insight tabs show the national comparison, local variation, annual versus summer sales results and adverse long-horizon interval coverage. A small temperature control explains degree days and is labeled as a teaching illustration.
- The explorer offers National, Indiana and Midwest-5, 29 eligible procedures on the unchanged FIX40/ALL panel, plain-language names or method codes, chart/table views, exact selected CSV downloads and shareable geography/method selections.
- `normal-weather/research.html` preserves all five existing research tabs, including all history panels, construction, source checks, uncertainty and utility sales. Existing `normal-weather/index.html?view=...` links automatically carry their full query/hash to this route.
- The build reads the existing frozen gzip partitions and restores partition context fields. It checks the expected 87 geography rows, eight primary annual/summer score rows and four Y10 95% coverage rows. A regression test compares the complete embedded geography payload with those partitions and checks sales/interval sample eligibility. No model fits, scores or publication data changed.
- The editorial page is self-contained and adds no external network dependencies. Global navigation and original study downloads remain available. The preserved research route uses the existing React client.

Verification: 46 tests; root/project-prefix production builds and immutable data checks; guided desktop and narrow CSS viewport checks, interactive insights, geography selection, full method list, table and download. Physical-device, Firefox and comprehensive accessibility coverage retain the existing review limits. The private QA harness is excluded from production.

## Seasonal sales clarification (January 2027)

The sales insight now leads with the annual improvement (GBC annual RMSE lower by1.25%) and adverse summer result (RMSE higher by5.67%). GBC had the lowest annual sales RMSE among the four inputs tested in this illustration; this is not a universal superiority claim.

A separately labeled exploratory winter follow-up sums signed monthly forecast-minus-actual errors before calculating RMSE across the same12 primary target years2013–2024. Winter comprises January, February and December within each calendar-year forecast; no predictions issued at different origins are stitched into a continuous winter. R20 RMSE is123.78484545216187GWh; GBC119.70920905592901GWh, a3.2925164476680147% reduction. The broader grouping (January–March plus November–December) yields a1.9985990702774403% GBC gain. Seasonal RMSEs are not additive. These follow-ups were not prespecified endpoints and do not change frozen SI results or data bytes. Code: scripts/seasonal-sales.mjs; duplicate/missing-target and exact-source regression checks accompany the calculation.
