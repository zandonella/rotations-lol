# Rotations.lol front-end performance results

Everything here comes from measurements in `perf/raw/`. Every number is a lab number from a local production build. Nothing is field (CrUX) data. The DevTools trace was not done (see section 7). Phase 5 is in section 7a.

## 1. Environment

| Item | Value |
|---|---|
| Machine | Intel Core i7-14700K, 32 GB RAM, Windows 11 Home (build 26300) |
| Chrome | HeadlessChrome 158.0.0.0 (`--headless=new`) |
| Lighthouse | 13.7.0 (installed outside the repo) |
| Node / npm | 22.19.0 / 11.6.0 |
| Server | Stock `nginx:alpine` in Docker with the repo's `nginx.conf` (gzip at nginx's default level, no Brotli, immutable `/assets/` caching), port 8080 to 8084 |
| Baseline commit | `63ef1ae` (equal to `origin/main`) |
| Data | Local Supabase, synced read-only from production on 2026-12-07 (17,048 items). Builds therefore prerender 17,048 item pages, not production's exact count. Lab data requests hit local Postgres, so production data latency is not modeled |
| Blocked URLs | `*umami.rotations.lol*`, so lab runs do not hit production analytics |
| Test URLs | `/`, `/sales`, `/skins/academy-ahri-103006` |

Two throttling methods were used, and the tables say which.

- **Simulated** is Lighthouse's default (mobile 4x CPU, slow 4G, desktop preset). It models the network from an unthrottled observation. On a localhost server it cannot show changes in paint order, because the whole page arrives before the first paint.
- **Applied** (`--throttling-method=devtools`) throttles Chrome itself. All comparisons that matter in this report use applied throttling and interleave the builds run by run (build A, B, C, then the next run), so drift in machine state hits every build equally.

Each configuration has 5 runs and the tables show medians. One configuration (desktop sales on build B in the Phase 3 set) has 4 runs because the job was stopped.

Lab values differ a lot from the field values quoted in the handoff (LCP 2.3 s, FCP 2.4 s desktop). The two should not be compared or mixed.

## 2. Bundle baseline (Phase 1, `63ef1ae`)

Vite output is in `perf/build-logs/build-baseline.log`. The entry is one monolithic chunk, so every URL has the same first load. Lazy route chunks (for example `ItemPage` at 4.3 kB gzip, `catalog` at 10.5 kB gzip) load after render.

| Resource | Raw | gzip -9 | Served by nginx (default gzip) |
|---|---|---|---|
| Entry JS `index-*.js` | 822 kB | 254.3 kB | about 295 kB |
| CSS | 81.5 kB | 14.5 kB | about 18 kB |
| Latin Inter font (loaded) | 72.9 kB | n/a | 73 kB (already woff2) |
| First-load JS plus CSS | 903.6 kB | 268.8 kB (Brotli 11 would be 222.1 kB) | |

Largest groups in the entry chunk (`perf/raw/baseline-entry-chunk-sourcemap.json`, raw bytes): `react-dom` 181 kB, `validator` 137 kB, application source 124 kB, `@supabase/auth-js` 85 kB, `react-router` 37 kB, `@supabase/realtime-js` 35 kB, `sonner` 34 kB, `tailwind-merge` 25 kB, `@supabase/storage-js` 23 kB, `react-icons` 17 kB. Largest single modules: react-dom client 177 kB, `GoTrueClient` 51 kB, react-router 37 kB, sonner 34 kB, tailwind-merge 25 kB, storage-js 23 kB, `pages.ts` 19 kB, validator `isTaxID` 16 kB, `react-icons/lu` 12 kB, `RealtimeClient` 11 kB.

Findings against the handoff hypotheses.

1. Prerendered HTML does not paint early, confirmed in code. It is hidden for 2 s, and it is a plain crawler copy that does not match React's output, so `hydrateRoot` would not adopt it. See section 5.
2. `validator` (137 kB raw) is only used by the sign in forms. The Supabase packages add about 170 kB, mostly unused on public pages. `react-icons` is small (17 kB) and `lucide-react` is not in the entry chunk, so duplicate icon libraries are not a real problem.
3. Images are mostly fine. Most `<img>` tags in rendered pages already have lazy loading and the item hero uses `fetchpriority="high"`. This hypothesis was mostly wrong.
4. TTFB cannot be assessed from a local server.

## 3. Baseline lab numbers (Phase 2, `63ef1ae`, simulated, 5-run medians)

See `perf/raw/baseline-summary.json`. Mobile home scored 78 (FCP 2.48 s, LCP 5.17 s, TBT 17 ms, CLS 0). Mobile sales scored 78, and mobile item scored 65 with CLS 0.379. Desktop home 97, sales 96, item 80 (CLS 0.388). The full table is in section 4 as the "before" side.

## 4. Improvement shipped: load the sign in dialog on demand (`17c69a5`)

`Navbar.tsx` now lazy-loads `AuthModal` (and with it the `validator` library) the first time the dialog opens. The entry chunk fell from 822 kB to 673 kB raw. First-load JS fell from 254.3 kB to 206.9 kB (gzip -9, -18.6%), and JS plus CSS from 268.8 kB to 221.4 kB (-17.6%). Served JS fell from 295 kB to 242 kB (-18%). Page titles, meta tags, canonicals and JSON-LD hash identically before and after (`perf/raw/*-seo.json`).

**Applied throttling, interleaved, build A (`63ef1ae`) vs build B (`17c69a5`).** This is the most reliable comparison.

| Config | Score | FCP | LCP | TBT | CLS | JS transferred |
|---|---|---|---|---|---|---|
| mobile sales | 80 → 84 | 3.36 s → 3.05 s (-9%) | 3.65 s → 3.31 s (-9%) | 87 → 98 ms | 0.084 → 0.084 | 295 → 242 kB (-18%) |
| mobile item | 52 → 53 | 3.52 s → 3.20 s (-9%) | 5.75 s → 5.51 s (-4%) | 68 → 55 ms | 0.379 → 0.379 | 302 → 249 kB (-18%) |
| mobile home | 82 → 86 | 3.37 s → 3.12 s (-8%) | 3.71 s → 3.41 s (-8%) | 72 → 61 ms | 0.000 → 0.000 | 295 → 242 kB (-18%) |
| desktop sales | 100 → 100 | 0.10 s → 0.19 s (+91%) | 0.38 s → 0.35 s (-7%) | 0 → 0 ms | 0.059 → 0.059 | 295 → 242 kB (-18%) |
| desktop item | 82 → 78 | 0.10 s → 0.12 s (+18%) | 0.51 s → 0.52 s (+2%) | 0 → 0 ms | 0.388 → 0.388 | 302 → 249 kB (-18%) |
| desktop home | 100 → 100 | 0.11 s → 0.21 s (+102%) | 0.25 s → 0.22 s (-13%) | 0 → 0 ms | 0.029 → 0.029 | 295 → 242 kB (-18%) |

The simulated comparison, run in separate sessions, agrees in direction (mobile FCP -12%, mobile LCP -6%):

| Config | Score | FCP | LCP | TBT | CLS | JS transferred |
|---|---|---|---|---|---|---|
| mobile sales | 78 → 80 | 2.50 s → 2.20 s (-12%) | 4.66 s → 4.36 s (-6%) | 25 → 33 ms | 0.094 → 0.094 | 295 → 242 kB (-18%) |
| mobile item | 65 → 67 | 0.90 s → 0.90 s (-0%) | 4.82 s → 4.46 s (-7%) | 7 → 7 ms | 0.379 → 0.379 | 302 → 249 kB (-18%) |
| mobile home | 78 → 80 | 2.48 s → 2.18 s (-12%) | 5.17 s → 4.87 s (-6%) | 17 → 32 ms | 0.000 → 0.000 | 295 → 242 kB (-18%) |
| desktop sales | 96 → 98 | 0.55 s → 0.47 s (-15%) | 1.30 s → 1.13 s (-13%) | 0 → 0 ms | 0.059 → 0.059 | 295 → 242 kB (-18%) |
| desktop item | 80 → 80 | 0.24 s → 0.24 s (-0%) | 1.02 s → 1.00 s (-2%) | 0 → 0 ms | 0.388 → 0.388 | 302 → 249 kB (-18%) |
| desktop home | 97 → 100 | 0.54 s → 0.46 s (-15%) | 1.20 s → 0.46 s (-61%) | 0 → 0 ms | 0.029 → 0.017 | 295 → 242 kB (-18%) |

Notes.

- Desktop FCP and LCP under applied throttling are tens to low hundreds of milliseconds, so the large percentages in the desktop rows are noise and should not be used.
- TBT on mobile sales rose by 11 ms (applied) and 8 ms (simulated), and on mobile home rose from 17 to 32 ms (simulated). All TBT values stay small. See section 6.
- The item page FCP did not change in the applied runs, so the size cut did not reach its first paint.

## 5. Experiments that were measured and rejected

### Visible prerender (`8c2debe`, record only, change not kept)

`scripts/generateRouteHtml.ts` hides the prerendered crawler HTML for 2 s. Removing that hide, build B vs the same build with the hide removed, interleaved, applied throttling:

| Config | Score | FCP | LCP | TBT | CLS | JS transferred |
|---|---|---|---|---|---|---|
| mobile sales | 85 → 68 | 3.04 s → 1.52 s (-50%) | 3.29 s → 3.33 s (+1%) | 85 → 111 ms | 0.084 → 0.669 | 242 → 242 kB (+0%) |
| mobile item | 54 → 75 | 3.20 s → 1.62 s (-49%) | 5.50 s → 1.63 s (-70%) | 84 → 67 ms | 0.379 → 0.675 | 249 → 249 kB (+0%) |
| mobile home | 86 → 69 | 3.06 s → 1.54 s (-50%) | 3.36 s → 3.40 s (+1%) | 33 → 55 ms | 0.000 → 0.582 | 242 → 242 kB (+0%) |
| desktop sales | 100 → 100 | 0.09 s → 0.12 s (+24%) | 0.37 s → 0.37 s (+0%) | 0 → 0 ms | 0.059 → 0.059 | 242 → 242 kB (+0%) |
| desktop item | 82 → 82 | 0.13 s → 0.11 s (-15%) | 0.51 s → 0.50 s (-2%) | 0 → 0 ms | 0.388 → 0.388 | 249 → 249 kB (+0%) |
| desktop home | 100 → 100 | 0.11 s → 0.09 s (-15%) | 0.24 s → 0.22 s (-7%) | 0 → 0 ms | 0.017 → 0.029 | 242 → 242 kB (+0%) |

First contentful paint on mobile halves (about 3.1 s to 1.5 s) and the item page LCP falls 70 percent, but CLS goes from 0 to 0.58 on home, from 0.084 to 0.67 on sales and from 0.379 to 0.675 on item. The visible plain page is replaced by the styled React page, which shifts everything. That breaks the requirement that CLS must not get worse, and it would push the CrUX CLS (0.02 today) out of the Good range, so the change was reverted. A version whose prerendered layout matches the React layout could capture the paint gain without the shift. That is a larger piece of work and was not attempted. `hydrateRoot` was not tried because the prerendered markup is not React output.

An earlier simulated run of this change appeared to show no effect. That result was invalid. The server had not been replaced and the run measured a different build. The `prerender-visible` and `dt-C` raw folders are in fact the **item skeleton** build, and the table below uses them for that experiment only. The valid prerender data is in `dt2-*`.

### Item skeleton minimum height (`6def763`, record only)

A full screen minimum height on the item loading skeleton, aimed at the 0.38 footer shift on item pages. Build B vs the skeleton build, applied throttling:

| Config | Score | FCP | LCP | TBT | CLS | JS transferred |
|---|---|---|---|---|---|---|
| mobile item | 53 → 52 | 3.20 s → 3.20 s (+0%) | 5.51 s → 5.54 s (+1%) | 55 → 127 ms | 0.379 → 0.401 | 249 → 249 kB (+0%) |
| desktop item | 78 → 81 | 0.12 s → 0.16 s (+33%) | 0.52 s → 0.52 s (+1%) | 0 → 0 ms | 0.388 → 0.412 | 249 → 249 kB (+0%) |

CLS did not improve (0.379 to 0.401 on mobile) and the change was reverted. The cause of the item page shift is still unknown.

## 6. Phase 3: the October overhaul against the commit before it

`b4b3a76` (before the redesign) vs `63ef1ae` (current main), applied throttling, interleaved with build B, `/` and `/sales` only. First load there was 273.0 kB gzip -9 JS plus CSS (JS 262.6 kB, CSS 10.4 kB), against 268.8 kB on main, so about 1.5% smaller on main. The pre-overhaul commit also ships one monolithic entry chunk at first load.

| Config | Score | FCP | LCP | TBT | CLS | JS transferred |
|---|---|---|---|---|---|---|
| mobile sales | 87 → 81 | 3.21 s → 3.35 s (+4%) | 3.21 s → 3.58 s (+12%) | 19 → 70 ms | 0.003 → 0.084 | 306 → 295 kB (-3%) |
| mobile home | 86 → 83 | 3.33 s → 3.34 s (+0%) | 3.33 s → 3.66 s (+10%) | 0 → 102 ms | 0.011 → 0.000 | 306 → 295 kB (-3%) |
| desktop sales | 100 → 100 | 0.19 s → 0.11 s (-42%) | 0.19 s → 0.38 s (+95%) | 0 → 0 ms | 0.013 → 0.059 | 306 → 295 kB (-3%) |
| desktop home | 100 → 100 | 0.22 s → 0.25 s (+10%) | 0.22 s → 0.25 s (+12%) | 0 → 0 ms | 0.001 → 0.017 | 306 → 295 kB (-3%) |

**Caveat.** `e045c28` was a full redesign, not only code splitting, so this must be described as "the October overhaul" and not as a code splitting gain or loss. Mobile lab results for main are slightly worse than the commit before it (LCP +10 to +12%, TBT 0 to 102 ms on home), and CLS on sales is worse (0.003 to 0.084). Code splitting alone did not reduce first-load JS. Pre-overhaul builds prerender only the 10 main routes and no item pages, and `/skins/...` was not tested. One configuration in this set has 4 runs, not 5.

## 7. Worse, unmeasured, and not done

- Mobile TBT rose on home and sales after the lazy dialog change (small absolute values).
- The overhaul made mobile lab LCP, TBT and sales CLS slightly worse than before it (section 6).
- Item page CLS (0.38 to 0.41 in the lab) is poor and the cause was not found. It shifted by about 0.02 between sessions with no related code change, which is the level of session-to-session drift.
- The Lighthouse score for the item page (about 52 under applied mobile throttling) is dominated by that shift.
- **Not done:** the DevTools performance trace, the Supabase client trimming, and any nginx change. nginx currently serves the entry chunk at about 295 kB because it uses its default gzip level, against 254 kB at gzip -9 and about 222 kB at Brotli. A higher gzip level or Brotli would be a deployment change, so it was not touched and needs the owner's approval.
- **Not measurable here:** production TTFB and CDN effects, PSI Mobile and Origin field data, the Search Console report, and real user data latency.
- Production builds use production data. These builds used a local copy synced on 2026-12-07.

## 8. Resume claims (all lab, none field)

1. **Lab.** "Cut first-load JavaScript by 19% (254 kB to 207 kB gzip) by lazy-loading the sign in dialog and its validation library out of the entry chunk." Supported by section 4: the entry chunk fell from 822 kB to 673 kB raw and first-load JS plus CSS fell from 268.8 kB to 221.4 kB.
2. **Lab.** "Improved mobile lab FCP and LCP by about 8 to 9 percent on the home and sales pages (home FCP 3.37 s to 3.12 s, LCP 3.71 s to 3.41 s, Lighthouse score 82 to 86) using an interleaved A/B method with applied throttling." Supported by the applied table in section 4. Report the range and the method, not just a single peak value.
3. **Lab.** "Built a reproducible Lighthouse harness (production build in nginx, interleaved A/B runs, median of 5, raw JSON committed) with more than 300 runs, and used it to reject two plausible optimizations on evidence, including a prerender change that halved mobile FCP but raised CLS from 0 to 0.58." Supported by section 5 and `perf/raw/`.
4. **Lab, do not claim a gain.** "Found that the October redesign did not reduce first-load JavaScript or mobile lab LCP." Supported by section 6. Present it as a finding, not an improvement.

Field (CrUX) claims about any change are only possible about 28 days after the change is live in production. Nothing from this branch is deployed.

## 9. Commands and files

```
npm ci && npm run build                                  # full build with item pages
node perf/scripts/first-load.mjs dist / /sales /skins/academy-ahri-103006
node perf/scripts/seo-fingerprint.mjs dist               # compares page head tags and sitemaps
bash perf/scripts/serve.sh 8080 dist perf-nginx          # nginx:alpine with nginx.conf
bash perf/scripts/lh-run.sh <label> 5 8080               # simulated, 5 runs per config
bash perf/scripts/lh-ab.sh <prefix> A:8081 B:8082        # applied throttling, interleaved
node perf/scripts/summarize.mjs perf/raw/<dir>           # medians
node perf/scripts/table.mjs <before.json> <after.json>
```

`LH_BIN` points to the Lighthouse 13.7.0 CLI and `CHROME_PATH` to Chrome 158. Raw Lighthouse JSON is in `perf/raw/<label>/`. Build logs are in `perf/build-logs/`. The A, B and P builds were made in temporary git worktrees of `63ef1ae`, `17c69a5` and `b4b3a76`.

Each Lighthouse folder is named by prefix and build. `baseline` and `lazy-auth-modal` are simulated runs. `dt-A`, `dt-B` and `dt-C` are applied, with C actually being the item skeleton build. `dt2-B` and `dt2-D` compare B with the visible prerender build. `p3-P`, `p3-A` and `p3-B` are the Phase 3 set.

## 7a. Phase 5, CI size budget

`perf/budget.json` sets a limit of 230,000 bytes for first-load JavaScript plus CSS of `/` at gzip -9. The current build measures 221.5 kB, so the limit leaves about 4% of headroom. `perf/scripts/check-budget.mjs` reads the built `dist/` and exits non-zero when over budget. `.github/workflows/bundle-budget.yml` runs it on every pull request after `npx vite build`. The workflow has not run on GitHub, because nothing was pushed.

Demonstration, run locally with `npx tsc -b && npx vite build && node perf/scripts/check-budget.mjs dist`.

| Commit | First-load JS + CSS (gzip -9) | Result |
|---|---|---|
| `80a7eea` budget added | 221.5 kB | passes, `perf/raw/budget-pass.txt` |
| `25c6bf2` deliberate bloat (imports every icon eagerly) | 375.2 kB | fails, exit 1, `perf/raw/budget-fail.txt` |

The bloat commit was reverted right after the run. The budget is a lab size check only and says nothing about field performance.
