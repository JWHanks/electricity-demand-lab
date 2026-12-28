# Electricity Demand Lab

Independent public-data research on electricity demand, weather normals and forecasting, with Indiana, Midwest and US comparisons. This is not an AES product or an operational utility forecast.

## Repository status

A9 accepted with documented limitations. Reviewed application: 0.9.0-rc.1. This repository stores the reviewed source and public-safe publication extracts. GitHub Pages is not enabled; there are no active deployment workflows. Public web hosting requires separate authorization.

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

Default builds exclude QA pages and diagnostic globals. `VITE_QA=true` enables a local verification build only. `PUBLIC_RELEASE=true` changes candidate labeling for a separately approved release build; it does not create a repository, enable Pages or deploy anything. Do not enable public hosting or add deployment workflows without approval.

## Verification and limitations

Automated checks: 39 tests; 9,040 static checks per root/subdirectory build, including 4,392 immutable publication hashes; source-value, scale, matching and timing-cutoff audits. Guided Chrome, Firefox and physical iPhone Safari functional checks plus native Firefox zoom, keyboard and basic Windows Narrator smoke checks were completed. Local uncached/cached Firefox network Finish samples were 596/751ms; these are not full-rendering or public/mobile-network benchmarks.

Desktop Safari was unavailable. Exhaustive accessibility/current-version coverage and controlled cold/mobile rendering/interaction performance remain incomplete. Real-host logged-out HTTPS, gzip headers and download-filename checks have not yet occurred. Missing favicon is cosmetic. These limitations were explicitly accepted for A9; public hosting remains a separate decision.

## Attribution

Runtime dependency licenses are included in `public/THIRD_PARTY_NOTICES.txt`. Original source archives retain their own terms and permission status. No private Forecast Scenario Lab, frozen research database, credentials or private review materials are included.
