# A10 public release verification

Release date: 27 December 2026 (America/New_York). Deployment: 28 December 2026, approximately 01:04 UTC.

Website: https://jwhanks.github.io/electricity-demand-lab/

Account renamed from Zorinth to JWHanks after the initial release. The website and workflow links above/below use the current account. The release identities and checks below describe the original A10 deployment; later chart fixes remain in subsequent commits. The former zorinth.github.io address does not redirect.

## Release identity

- Accepted application: 0.9.0-rc.1.
- Accepted data: EDL-publication-2026-12-27-v1.
- Uploaded A9 content commit: bb23ce485e0bea764482138fd964fae1e24093d3.
- Uploaded A9 tree: 9eda065e22cfe1b05fa3edde3fefd40160480dec, identical to the verified 4,443-file / 191,273,916-byte package.
- Deployed source commit: c75aad2dc34df5f5c0dd4dde3734a987601083b8.
- Successful manual workflow: https://github.com/JWHanks/electricity-demand-lab/actions/runs/52199392268
- Pages artifact: 18012375348, 185,790,107 bytes; SHA256 de269d41d99b56ab06ad72567dcdfe359e393eaae7243dd44fe39931c44e05fd.
- Artifact expires 29 December 2026 at 01:03:53 UTC; do not treat it as permanent rollback storage. Source and lockfile remain in Git.
- Live build-meta.json identifies this exact source commit, public_release=true and base=/electricity-demand-lab/.

## Deployment controls

Only workflow_dispatch on main can build and deploy. There is no push, pull-request or scheduled publication trigger. Actions are pinned to immutable revisions from the official Vite deployment example. Build permissions are contents:read; only the deploy job receives pages:write and id-token:write. Build runs npm ci, npm test, the public project-subdirectory build and npm run check:build before uploading dist. Public designation removes the candidate badge/noindex; QA output and diagnostic globals remain excluded.

GitHub Pages uses GitHub Actions, the default github.io project URL and enforced HTTPS. No custom domain, paid service, analytics, new data or model estimation was introduced. Original private Scenario Lab and frozen research databases remain outside this repository.

## Passed checks

- Local public build: 39 tests and 9,040 static checks, including all 4,392 immutable publication hashes.
- GitHub clean dependency install, tests, build, static checks, artifact upload and deploy all succeeded.
- Anonymous HTTP client without account cookies: HTTP 200 for all five HTML routes, build metadata, catalog, checksums, coverage and field dictionary.
- Ten representative dataset JSON/CSV pairs: 20 HTTP 200 responses, valid decoding and byte-identical accepted content after HTTP content decoding. Samples cover EIA, MW5, weather, point forecasts, intervals, structural history/detection and reserve.
- Host behavior: HTML/catalog/CSV metadata can use HTTP Content-Encoding:gzip; archived .json.gz/.csv.gz are served as application/gzip without Content-Encoding in sampled requests. Production loading and both compressed-download formats work.
- Live Chrome: Indiana/US index link restored both series and January 2015 base, with 282 valid values / six gaps. Changing to mixed US/state levels showed the honest comparable-scale gate.
- Live weather profiles, matched weather performance and fixed-parameter demand sensitivity loaded; sensitivity retained 59 matched cases per normal for the default recent selection.
- Live forecast accuracy, uncertainty, structural and reserve views loaded. Default uncertainty retained 96 keys / 90% nominal / minimum 24 resolved errors. Structural retrospective markers rendered; origin-restricted forecasts remained separate. Exposed reserve retained its fixed December 2024 origin and 21 common keys.
- Displayed browser CSV: 288 rows, 282 nonmissing display values, Indiana and US series, both January 2015 index values exactly 100.
- Complete browser download: Indiana monthly source CSV gzip, 67,972 bytes / 2,445 records, exactly identical to the accepted gzip file.
- Copy link reported success; current query state and direct comparison-link restoration were checked. Independent system clipboard readback was not established.
- Methods/download catalog and static public landing page were inspected. Archived research designation and research qualifications remain visible.

## Remaining review items and accepted limits

A10 is deployed and the automated/live Chrome release checks passed. Joint review remains open for the live site on the user's Windows Firefox and physical iPhone, including actual OS-visible download names and copying a view link into a new tab. Browser download contents were verified; the automation interface did not expose suggested filenames, and browser policy prevented opening the internal downloads page, so filename verification is not claimed.

Retain accepted A9 limits: no desktop Safari test (no Mac), no exhaustive accessibility/current-browser matrix or controlled cold-mobile rendering benchmark. Local/HTTP timings do not establish end-to-end mobile performance. Optional archive provenance links may require permission; essential data are bundled and publicly accessible. Existing cosmetic missing favicon remains a disclosed limitation. Frozen research coverage, revised-vintage limits, sparse long horizons, exposed-reserve restrictions and retrospective/forecast distinctions are unchanged.

## Rollback and future changes

Before changing the site, review and test source changes and keep publication extracts immutable. Ordinary commits do not deploy. Re-run the workflow for the reviewed main revision when ready. If release failure requires immediate rollback, disable Pages through repository settings, or restore the reviewed source revision on main through a normal reviewed revert and dispatch again. Record the resulting deployed SHA and repeat the public checks. Short-lived workflow artifacts are not the permanent rollback record.
