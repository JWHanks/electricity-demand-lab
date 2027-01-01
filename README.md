# Electricity Demand Lab

Independent public-data research on electricity demand, weather normals and forecasting, with Indiana, Midwest and US comparisons. This is not an AES product or an operational utility forecast.

## Repository status

A9 accepted with documented limitations. Application: 0.9.0-rc.1; A10 public release authorized and deployed on 27 December 2026. Live website: https://jwhanks.github.io/electricity-demand-lab/ . This repository stores the reviewed source and public-safe publication extracts. See [release verification](docs/A10_Release_Verification.md) for the exact deployed commit, checks and remaining review items.

## Run locally

Use Node 24 and the committed lockfile:

```sh
npm ci
npm test
npm run build
npm run check:build
npm run dev
```

The preview command prints its local URL. Direct file URLs do not support data loading. For a GitHub project-subdirectory build, set `SITE_BASE=/electricity-demand-lab/` before `npm run build`. In PowerShell, use `$env:SITE_BASE='/electricity-demand-lab/'`.

## Data and interpretation

The accepted publication release is `EDL-publication-2026-12-27-v1`, stored once under `public/publication/`. Its README, coverage, dictionary, metric scales, source fingerprints, headline ledger and SHA256SUMS travel with the data. All essential exhibit data are local static assets; optional original research archives may require permission.

Research inputs, model dispositions, saved scores, bounds and interpretations are frozen. Do not refit, recalibrate, fill missing results or use exposed reserve to select a new winner. Full-sample structural descriptions and realized-weather attribution are retrospective, distinct from origin-restricted forecasts. Historical vintages and overlapping/sparse evaluations limit generalization.

## Build controls

Default builds exclude QA pages and diagnostic globals. `VITE_QA=true` enables a local verification build only. `PUBLIC_RELEASE=true` changes candidate labeling for a separately approved release build; it does not create a repository, enable Pages or deploy anything. The authorized Pages workflow at `.github/workflows/pages.yml` runs only through `workflow_dispatch` on `main`; ordinary pushes do not publish. To deploy a reviewed revision, run “Publish reviewed Electricity Demand Lab” from Actions. It uses pinned actions, Node 24, `npm ci`, tests, the public subdirectory build, immutable-data checks and separate deployment permissions.

## Verification and limitations

Automated checks: 39 tests; 9,040 static checks per root/subdirectory build, including 4,392 immutable publication hashes; source-value, scale, matching and timing-cutoff audits. Guided Chrome, Firefox and physical iPhone Safari functional checks plus native Firefox zoom, keyboard and basic Windows Narrator smoke checks were completed. Local uncached/cached Firefox network Finish samples were 596/751ms; these are not full-rendering or public/mobile-network benchmarks.

Desktop Safari was unavailable. Exhaustive accessibility/current-version coverage and controlled cold/mobile rendering/interaction performance remain incomplete. A10 anonymous HTTPS checks passed for all five routes and 20 representative compressed data/download files, with all sampled publication bytes matching the accepted package. Live Chrome laboratory views and CSV contents passed smoke checks. A final live Firefox/iPhone check and OS-visible download filenames remain user review items. Missing favicon is cosmetic. These limitations were explicitly accepted for A9; A10 publication was separately authorized. The public site does not depend on Google/ChatGPT authentication.

## Attribution

Runtime dependency licenses are included in `public/THIRD_PARTY_NOTICES.txt`. Original source archives retain their own terms and permission status. No private Forecast Scenario Lab, frozen research database, credentials or private review materials are included.

## Normal Weather Study integration candidate

Adds `/normal-weather/index.html` with comparison, input construction, uncertainty, source checks and a public AES Indiana residential sales illustration. The earlier WN-1 Weather Lab remains separate. New data release `NW-study-2026-12-30-v1` lives under `public/normal-weather-v1/`; its 21 datasets and 110 partitions are frozen D7 exports. No research models are rerun by the application. See [integration verification](docs/Normal_Weather_Integration_Verification.md). Publishing this candidate remains a separate explicit action.

## Editorial weather-study page

The approved January 2027 layout puts the introduction and key insights above a saved-data explorer at `/normal-weather/index.html`. The original detailed study tabs remain at `/normal-weather/research.html`; existing `?view=...` links continue to work. See [layout and preservation details](docs/Weather_Editorial_Layout.md). Both frozen data releases are unchanged.
