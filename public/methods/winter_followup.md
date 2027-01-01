# Exploratory winter sales follow-up

This follow-up reaggregates saved monthly errors from the expanded study's public AES Indiana residential illustration. It does not refit or select a model and is not an operational AES forecast.

## Inputs and grouping

- Release: NW-study-2026-12-30-v1.
- Dataset: sales_monthly, primary panel, target years 2013–2024.
- Methods: R20, MIX, T40, GBC-EW10-30.
- Monthly error E = P − A: normal-weather-input sales forecast minus actual sales, in GWh.
- Main winter follow-up: months 1, 2 and 12 within each target calendar year's saved forecast.
- Broader sensitivity: months 1, 2, 3, 11 and 12 within that same calendar-year forecast.

These are not continuous December–February or November–March cross-year winters. All selected months must exist exactly once for every method/year. Missing or nonfinite errors stop the aggregation.

## Calculations

For each method and year, first sum the selected monthly E values. Calculate RMSE as the square root of the mean squared seasonal error over the 12 years. Calculate MAE and signed bias from those same seasonal errors. The RMSE improvement percentage is 100 × (1 − method RMSE / R20 RMSE).

Sum errors before squaring; do not sum monthly RMSEs. Positive improvement means lower seasonal sales RMSE than R20. Signed bias uses forecast minus actual.

## Interpretation

This is an exploratory descriptive follow-up after the original annual and June–September summer results were examined. It is not a prespecified seasonal headline, independent holdout, significance test, savings estimate or calibrated risk statement. Winter and broader-winter results must retain separate labels. The annual result and adverse summer result remain part of the interpretation.

## Reproduction and sources

The exact implementation is scripts/seasonal-sales.mjs in the public electricity-demand-lab repository. It consumes the public sales_monthly partitions listed in normal-weather-v1/metadata/sales_monthly.json. Those metadata and the release SHA256SUMS identify the original saved files. The page generator calls the same routine for both month sets.
