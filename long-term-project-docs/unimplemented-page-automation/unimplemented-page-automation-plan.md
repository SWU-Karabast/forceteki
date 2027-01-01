# Unimplemented page automation: implementation plan

**Status:** tracked in [unimplemented-page-automation-progress.md](unimplemented-page-automation-progress.md) · **Date:** 2026-12-05 · **Branch:** `ammayberry1/unimplemented-project` · **Design:** [unimplemented-page-automation-proposal.md](unimplemented-page-automation-proposal.md) (approved)

**Rendered copies:** [design](https://claude.ai/artifact/QgGnPPMPsGESmNABKDigM1) · [implementation plan](https://claude.ai/artifact/GsaBndVk6m9YMNwCcUh5zJ)

This plan turns the approved design into pull requests. For each PR it gives what it adds, how it's tested, and what it waits for. Section 1 shows which PRs different developers can work on at the same time. "Design §7" means section 7 of the design doc.

## 1. Who can work on what at the same time

### All PRs

Sizes are rough and relative, for assigning work.

| PR | Repo | What | Starts after | Size |
|---|---|---|---|---|
| BE1 | forceteki | Shared definitions: S3 key layout, labels, index schema and checks, per-set config, preview-set helper | — | S |
| BE2 | forceteki | Tool skeleton: commands and options, S3 storage layer, local working folder, local S3 in Docker | BE1 | M |
| BE3 | forceteki | swudb and FFG clients | BE1 | M |
| BE4 | forceteki | Image processing | BE1 | M |
| BE5 | forceteki | Stage pipeline at parity with Python, including tokens | BE2, BE3, BE4 | L |
| BE6 | forceteki | Labels, index upkeep, `pin`, `verify`, `rebuild-index`, `restore` | BE2 | M |
| BE7 | forceteki | Update runs and full runs | BE3, BE5, BE6 | M |
| BE8 | forceteki | Comparison tools: against the Python output, and bucket against bucket | BE2, BE4 | M |
| BE9 | forceteki | Server `card-status` endpoint | BE1 | M |
| BE10 | forceteki | Remove `get-unimplemented` | Cutover | S |
| BE11 | forceteki | FFG's new card database, and the FFG run | BE5 | M |
| FE1 | client | Configurable card image base URL | — | S |
| FE2 | client | New page | — (builds against a mocked response) | M |
| FE3 | client | Delete `images-scripts/`, update docs | Cutover | S |
| I0 | infra | Spike workflow | — | S |
| I1 | infra | CDK: GitHub OIDC provider, workflow role, staging bucket | — | M |
| I2 | infra | The workflows: swudb (update and full runs) and FFG | BE7, BE11 (drafting can start after BE2) | M |
| I3 | infra | Point the workflows at production | Cutover | S |

BE2, BE3 and BE4 ship together as one PR; they keep separate IDs in the progress file. Some steps are admin tasks rather than PRs: GitHub settings (A1), deploying I1 (A2), production bucket versioning if it is adopted (A3; an open decision, design §17), and the wiki pages (A4). Section 3 describes them.

### Phases

PRs in the same row can be worked on by different developers in parallel.

| Phase | In parallel |
|---|---|
| 1. Start | **BE1** · **FE1** · **FE2** (mocked response) · **I0** · **I1** |
| 2. After BE1 | **BE2** · **BE3** · **BE4** · **BE9**, while FE2 and I1 continue |
| 3. After BE2 | **BE6** · **BE8** (once BE4 is in) · **BE5** (once BE3 and BE4 are in) · **I2** drafted against the commands BE2 defines · A1 |
| 4. After BE5 and BE6 | **BE7** · **BE11** (which needs only BE5), then **I2** finished and A2 deployed |
| 5. Trial (stage 2) | One owner runs it; others fix what it finds |
| 6. Cutover (stage 3) | One owner, following the runbook in section 4 |
| 7. Cleanup | **BE10** · **FE3** |

**Critical path:** BE1 → BE2 → BE5 → BE7 → I2 → trial → cutover. Tracks B (BE9), D (FE1, FE2) and most of the infra work sit off it. Only the trial and the cutover need a single owner, because they change shared buckets and settings.

## 2. Pull requests

### BE1: Shared definitions (forceteki)

Both the tool (which writes) and the server (which reads) use these, so layout and checks exist in exactly one place.

- `server/utils/cardImages/CardImageKeys.ts`
  - The S3 key layout: `cards/{SET}/{locale}/{format}/{size}/{stem}.webp`, token keys `cards/_tokens/{locale}/{format}/{id}.webp`, and the index key `cards/{SET}/index.json`.
  - File stems `NNN`, `NNN-base` and `NNN-base2`, chosen by the enum `CardImageFace`.
  - Enums `CardImageLocale`, `CardImageFormat` and `CardImageSize`.
  - `cardMainFileLocation` / `cardMainFileKey`: the card's English, standard, large image. For a two-landscape-face leader that is `NNN-base`.
  - `parseCardImageKey`: turns a listed key back into its parts, and rejects anything that isn't written exactly as the builder writes it.
- `server/utils/cardImages/CardImageLabels.ts`
  - Label keys (S3 metadata): `kb-source`, `kb-source-etag`, `kb-processing-version` on every image, plus `kb-card-name`, `kb-orientation` and `kb-pinned` on a card's main file.
  - The enums `CardImageSource` (swudb, FFG, FFG English, English copy, manual) and `CardImageOrientation`.
  - Read and write functions backed by zod schemas. Reading returns `null` for missing or malformed labels, such as on a file uploaded in the AWS console.
  - The processing version lets a deliberate change to image settings find files made with older settings.
  - S3 metadata values must be ASCII, so card names are URI-encoded (Chirrut Îmwe, for example).
- `server/utils/cardImages/CardStatusIndex.ts`
  - The index schema (zod). Cards are a list, so a duplicate number can be caught, and the index records whether the run that built it allowed removals (`removalsAllowed`).
  - `checkCardStatusIndex(index, { setCode, lastGood })` and `parseCardStatusIndex(text, …)` run the checks from design §12: format, set code, each card number once and none above the set's card count, and every card the last good copy listed still listed unless the index allows removals.
  - A rejection names its problem (an enum) and gives a message saying what was wrong, for the server's Discord alert.
- `server/utils/cardImages/CardImageSetConfig.ts`: each set's card count, from `SwuSetData`, and the Python script's per-set special cases. A set that isn't in `SwuSetData` has no config.
  - Leader probing: numbers up to 30, plus IBH #53.
  - Two-landscape-face leaders: TWI #17.
  - swudb number widths: TS26 tries 2 digits then 1; everything else uses 3.
- `server/utils/deck/SwuSetData.ts`
  - `isInPreview(set)` (stage `Next` or `Future`) next to the existing `isReleased`.
  - Each set's `cardCount`, the set size printed on its cards. It is required, so a set can't be added without it, and it is known from the first preview. The Python script instead keeps its own table of limits: 265 unless a set has its own. forceteki-client #921 gave SKY its 267, and #939 gives every set its exact count.
  - `findSwuSet(code)`, matching case-insensitively.

**Tests** in `test/server/utils/cardImages/`, plus `test/server/utils/deck/SwuSetData.spec.ts`:
- key layout, including leader stems and tokens, and parsing keys back;
- labels round-trip, including non-ASCII names and malformed labels;
- every index-check outcome;
- set config lookups, including a card count for every set;
- `isInPreview` and `findSwuSet`.

**Done when** merged. From here on, nothing else builds keys or reads labels by hand.

### BE2: Tool skeleton, storage and local S3 (forceteki)

The tool lives in `server/scripts/cardImages/`:
- `jasmine-nongame.json` already runs specs under `server/scripts/**`, so its specs run in CI's non-game group;
- the server's `tsc` build and lint cover it. The lint rule that keeps devDependencies out of `server/` allows them in this folder, and `import-x/no-restricted-paths` stops the rest of `server/` importing it;
- it runs with ts-node, and nothing in the server imports it. Its compiled output lands in the server image but is never loaded.

Files:

- `server/scripts/cardImages/cli.ts`
  - Commands: `run` (the Python stages), `update`, `full`, `verify`, `rebuild-index`, `restore`, `pin`, `unpin`.
  - Options are parsed with Node's built-in `util.parseArgs`, so no new dependency.
  - The command and stage names are enums.
  - `--bucket` is required by every command, so nothing writes to production by default. `--set` names the sets for every command and is required by `run`.
  - The image tuning flags (`--large-dimension`, `--top-crop`, `--webp-quality` and the rest) are for experiments: a run that would upload images made with non-default values is refused unless it is a `--dry-run` or stops before `upload`.
- `server/scripts/cardImages/CardImagesOptions.ts`: defaults copied from the Python script.
  - sizes 400 / 200 / 180 / 100 px; crops 255 / 32 px; WebP quality 90;
  - 8 workers; 3 attempts, 10 s timeout;
  - both Cache-Control strings; the five locales.
- `storage/ICardImageStore.ts`: head, get, put (labels, Cache-Control, optional `If-Match` or `If-None-Match: *`), copy (replacing labels), list (with last-modified and ETag), list versions, get version. There is no delete.
- `storage/S3CardImageStore.ts`: the implementation, on `@aws-sdk/client-s3` (already a dependency). `--bucket` and `--endpoint` options; path-style requests for a local endpoint. S3 answers an `If-Match` on a missing key with 404, which the store reports as a failed condition like a 412.
- `test/helpers/cardImages/InMemoryCardImageStore.ts`: an in-memory store for specs, held to the same contract as S3 (`test/helpers/cardImages/CardImageStoreContract.ts`).
- `workdir/LocalWorkdir.ts`: the local downloads and processed tree, as the Python script keeps in `card-images/`. Add that folder to `.gitignore`.
- AWS credential check before any write, as the Python script does:
  - call STS GetCallerIdentity, adding `@aws-sdk/client-sts` as a devDependency if it isn't already present;
  - offer `aws sso login` when the token has expired, unless `--no-auto-login` is passed.
- `docker-compose.yml`: add `adobe/s3mock:5.2.3` on port 9090 with buckets `karabast-customization` and `karabast-data-local`. That's the same image and port the client repo's compose file uses for cosmetics, so run one of the two, not both.
- `package.json`:
  - `"card-images": "ts-node --transpile-only server/scripts/cardImages/cli.ts"` (CI's `tsc` does the type checking);
  - `sharp` (pinned) as a devDependency. The Dockerfile's runtime stage installs production dependencies only, so sharp never reaches the server image;
  - `"test-card-images-s3"`, which runs specs named `*.s3.ts` against the local S3 with their own jasmine config. Like the capture specs, they stay out of the normal spec groups.

**Tests:** option parsing; stage-range errors (exit code 2 when `--from` comes after `--to`); the AWS credential check with fake STS and login calls; the store contract, run against the in-memory store with the non-game specs and against S3Mock by `test-card-images-s3`.

**Done when** `npm run card-images -- run --set IC27 --to download --bucket karabast-data-local --endpoint http://localhost:9090` runs.

### BE3: swudb and FFG clients (forceteki)

This can be built alongside BE2 and BE4.

- `sources/SourceHttp.ts`
  - Wraps the server's existing `IHttpClient` / `RealHttpClient`.
  - Retry policy: 3 attempts with a 1–3 s jittered pause, retrying 5xx responses, network errors and timeouts. Any other answer, a 4xx included, is returned at once. Every request is retried, swudb card images included, which the Python script fetches only once.
  - A 10 s timeout covering the whole body, and a User-Agent that names Karabast.
  - Pauses go through `IScheduler`, so specs run on a virtual clock.
- `sources/SwudbClient.ts`
  - **Images:** conditional GETs (`If-None-Match`) returning not-modified, not-found, or bytes with ETag and last-modified. Any other answer, such as a 403 from Cloudflare or an HTML page, is an error, never a missing card. Leader probing (`-portrait`, then `-back`), the TS26 number widths, and token URLs: `T{SET}/T01.png`, `T{SET}/01.png`, then `{SET}/T01.png`, where IC27 keeps its tokens.
  - **API:** `getAllSets()`, and `getSetInfo(set)` validated strictly with zod. It uses only the Normal group (the others are Hyperspace, Hyperfoil, Showcase and Promo), separates the `T01` tokens, and trims names. Card numbers arrive as strings (`"001"`, `"T01"`).
  - **Clear errors when the API changes.** A failed call or a response that doesn't match the schema raises a dedicated error. It says which endpoint failed, the HTTP status, and which fields are missing or have changed type, so a broken run explains itself without anyone reading raw JSON.
- `sources/SwudbSetSizeCheck.ts`: checks a set's card count against swudb.
  - `compareSwudbSetSize` compares it with `getAllSets`' `cardCount`. When swudb leaves the count out, as it does for HMW, there is nothing to compare.
  - `checkRevealedCardNumbers` checks that `getSetInfo` reveals no card numbered above it.
  - A disagreement raises `SetSizeMismatchError`, which fails the job. One of the two counts is wrong, and only a person can tell which. GitHub emails a failed scheduled run only to whoever created the workflow or last changed its schedule, so the job posts its failure to Discord (I2). It isn't an API error, so it never starts the probing fallback.
- `sources/FfgClient.ts`: the per-set, per-locale index and the token lookup by `cardUid`, on FFG's previous API, which stopped answering on 2026-12-14. BE11 moves it to the new one.

**Tests** with the existing `FakeHttpClient` (`test/helpers/server/`), extended to send raw bodies and headers, fail like a broken network, or never answer:
- retry and timeout behavior;
- conditional-request outcomes;
- the TS26 and leader probe order;
- the token URL fallback;
- FFG filtering;
- `getAllSets` and `getSetInfo` failures and shape changes, including the exact error message each produces;
- the set-size checks: a matching count, a different one, none published, and revealed cards above the count.

### BE4: Image processing (forceteki)

This can be built alongside BE2 and BE3.

- `processing/PillowUnsharpMask.ts`: Pillow's UnsharpMask (radius 1, percent 50, threshold 10), ported from Pillow's C source and applied to sharp's raw pixel buffers. Pillow approximates the Gaussian blur with three box-blur passes at a single-precision radius, and sharpens only differences greater than the threshold.
- `processing/RgbImage.ts`: decoding to RGB, Lanczos (a = 3) resizing and WebP encoding on sharp, with WebP method 4 as Pillow uses by default.
- `processing/ImageVariants.ts`
  - **Standard large and small:** resize to a 400 or 200 px maximum with Lanczos, unsharp mask, WebP quality 90.
  - **Truncated large and small:** made from standard large. Skip landscape and too-short images; join the top 255 px and bottom 32 px; resize to 180 or 100 px; no sharpening.
  - **Tokens:** standard at 400 px with sharpening, truncated at 180 px.
- **Match Python exactly on dimensions** (`processing/ScaleToMax.ts`). Python truncates scaled sizes with `int()`, which sometimes leaves the long side a pixel short (399).
- **Transparency is dropped, not blended**, as the Python loader (`cv2.imread` followed by `COLOR_BGR2RGB`) does: a transparent pixel keeps the colour stored under it, in RGBA and palette PNGs alike, and greyscale becomes equal RGB. BE8's comparison confirms it on real images.

**Tests:** images generated inside the spec check dimensions, crop geometry, skip rules and transparency. The unsharp mask is checked byte for byte against Pillow 13.0.0's output on generated patterns (`fixtures/pillowReference.json`), and so are scaled sizes against the Python script's. No card art is committed to the repo.

### BE5: Stage pipeline at parity (forceteki)

- `stages/`:
  - **download:** English from swudb, including leaders, TS26 and two-landscape-face leaders; FFG locales with the leader face swap; the FFG English fallback (opt-in); `--overwrite-downloads`.
  - **resize, truncate.**
  - **fallback:** English copies, labelled as such; `--strict-locales` exits with code 3.
  - **check-exists:** HEAD; MD5 against ETag; multipart ETags; Cache-Control comparison; the five statuses as an enum.
  - **upload:** PUT with `image/webp`, Cache-Control and labels.
- Token mode (`--tokens T01=3941784506,…`) and several sets at once (`--set A,B`).
- **Uploads write each card's main file last** (design §6).
- **Header-only updates copy the labels.** They use CopyObject with metadata replaced, which drops all labels unless they are sent again.
- Exit codes match the Python script.
- The per-locale summaries keep the same content, though not the same text.

**Tests:** the behavior inventory in the appendix, one named spec per behavior, against the in-memory store and `FakeHttpClient`.

### BE6: Labels, index upkeep and maintenance commands (forceteki)

This can run alongside BE5 once BE2 is in.

- `index/IndexMaintainer.ts` implements design §6:
  - load the index, rebuilding it if it's missing or fails `checkCardStatusIndex`;
  - catch up by listing the set's main-file folder, then reading labels only for main files that are new or newer than their entry;
  - save only if something changed, with `Cache-Control: no-cache`.
- Locale-file rules:
  - English copies are refreshed when the English image changes;
  - FFG images are never overwritten;
  - an unlabelled locale file is left alone unless it's byte-identical to the English image.
- Commands:
  - `pin` / `unpin`: set or clear the pin, copying the other labels;
  - `verify`: check that every file of each card carries matching labels, and list the mismatches;
  - `rebuild-index`;
  - `restore --set X --before <time> [--cards …]`: copy back the newest version older than the given time, then catch the index up. It needs a versioned bucket: staging always, production only if versioning is adopted (design §17).

**Tests** cover the index scenarios from design §11 stage 1, on the in-memory store:
- new cards, a changed image, a pin;
- a run that stops before the main file, and two overlapping runs;
- a console upload without labels;
- a corrupted index being rebuilt;
- `restore` choosing the right versions.

### BE7: Update and full runs (forceteki)

- `commands/UpdateCommand.ts`, following design §7.
  - The sets come from `isInPreview`, or from `--set` while no set is in preview.
  - Each set's card count is checked against swudb first (`compareSwudbSetSize`), and against the cards `getSetInfo` reveals (`checkRevealedCardNumbers`). A disagreement fails the job before any of that set's images are processed, but the run's other sets still finish, so one set's problem doesn't hold up another's reveals.
  - There is no override for a count swudb gets wrong. If that happens, a PR adds one: a per-set entry naming the exact wrong value swudb reports. The check fails again if swudb changes to any other value, including the right one, so the entry gets removed.
  - Discovery uses `getSetInfo`. If BE3's client reports an API error:
    - the run puts that error at the top of its summary and posts it to Discord;
    - it falls back to probing numbers up to the set's card count, so reveals are still picked up until the client is fixed.
  - Only new cards are processed.
  - No FFG requests: the other locales get English copies of the new cards, and the FFG run (BE11) replaces them.
  - `getAllSets` is asked at most once per run, however many sets the run covers (BE5's set-size check asks once per set today). An update job doesn't ask at all: it takes the check job's answer from the workflow (I2) through an option. That keeps swudb's requests to the volumes in design §7.
  - The tool writes a counts file (`{ "IC27": 218 }`) for the workflow's cache, and only once every new card is processed.
- `commands/FullCommand.ts`, following design §7.
  - The same set-size checks as an update run.
  - Conditional requests for every revealed image; pinned cards skipped.
  - No FFG requests: the other locales get English copies, and the FFG run (BE11) replaces them.
  - Counts saved at the end.
- **Cache headers on release.** When a set leaves preview, the next full run also handles any set whose index still says preview. It rewrites that set's headers to the 1-year value and records the set as released in its index.
- Output:
  - a Markdown summary for the run page (`$GITHUB_STEP_SUMMARY`);
  - a small JSON result: new, changed, failed and pinned cards.
- **Per-card problems keep the job green.** A failed download or upload, or a held-back main file, is retried by the next run, so the job still succeeds and posts the problems to Discord instead. BE7 decides which problems are posted, and how a problem that repeats run after run is kept from flooding the channel.

**Tests:** scenario specs for both commands, including discovery falling back to probing, a failed card leaving the counts unchanged, a set-size mismatch failing the job while the other sets finish, no FFG requests, and one `getAllSets` call per run.

### BE8: Comparison tools (forceteki)

This can start once BE2 and BE4 are in.

- `compare/CompareWithPython.ts`
  - Compares two local output trees: missing or extra paths, dimension mismatches, and similarity per image (SSIM).
  - Writes an HTML page of side-by-side images for a human pass.
  - SSIM can come from a small devDependency or a short implementation.
- `compare/CompareBuckets.ts`: production against the staging bucket. Matching keys, dimensions and similarity, and labels present. Cards pinned in production are listed apart: they hold hand corrections the tool can't reproduce (ten in December 2026, for errors in FFG's images).
- **Calibrate the similarity threshold** on a sample before the trial. The design suggests SSIM of at least 0.99.

**Tests:** the report logic, on generated trees.

### BE9: Server `card-status` endpoint (forceteki)

This can be built alongside the whole of track A.

- `server/utils/cardStatus/CardStatusIndexCache.ts`
  - Keeps the last good index per preview set in memory.
  - Re-fetches on demand when its copy is more than 1 hour old, using `IScheduler.now()`.
  - One fetch at a time per set.
  - Conditional GET through the server's `IHttpClient`:
    - 304 → keep the copy and reset its age;
    - 200 → run `parseCardStatusIndex`, then accept it, or keep the last good copy and post one alert per rejected ETag;
    - network error → keep the last good copy and log a warning.
- `server/utils/cardStatus/CardStatusService.ts`
  - Builds the response from design §12. Each set's `cardCount` comes from `SwuSetData`.
  - Joins index entries with card data: index, then `_setCodeMap.json`, then `DeckValidator`.
  - Adds mock cards that have no image yet, and released sets' unimplemented cards.
- `DeckValidator`
  - A method that looks cards up by set code, and one that lists a set's cards.
  - `getUnimplementedCards` is refactored to share that code, not copied.
- `GameServer.ts`: `GET /api/card-status` (public), wired with `this.httpClient` and `this.scheduler`. Add the matching `RouteAuthManifest` row.
- `DiscordDispatcher.ts`: `formatAndSendCardIndexRejectedAsync(set, reason, etag)` on the existing server-error webhook.
- `server/env.ts`: `CARD_IMAGE_INDEX_BASE_URL`. It defaults to the production bucket, and a dev server points it at the staging bucket or the local S3.
- **Optional:** `FeatureFlag.CardStatusPage` (`exposeToClient`, off by default) for FE2.

**Tests:**
- The cache, on a virtual clock with `FakeHttpClient`: TTL, 304, rejected index, shrinking index, network error, one fetch at a time.
- The join: reprints through `_setCodeMap.json`, mock cards without images, cards known only from the index.
- The route, through `serverIntegration` with `harness.statsHttpClient.setResponse(...)` serving index files.
  - These specs go in a new area, `test/server/gamenode/cardStatus/`; add it to CLAUDE.md's list of spec areas.

### BE10: Remove `get-unimplemented` (forceteki)

After FE2 is live for everyone:
- remove the route, its manifest row, and any `DeckValidator` code left unused;
- update CLAUDE.md.

### BE11: FFG's new card database and the FFG run (forceteki)

This changes the stages BE5 adds, so it waits for BE5. It can be built alongside BE7.

FFG replaced the API BE3's client reads (design §3). This PR moves the tool to the new one, and gives FFG a run of its own (design §7).

- `sources/FfgClient.ts`, on `back.starwarsunlimited.com/api/card-database/cards`:
  - one request per set and locale, with the printing type `all` and the Standard variant type, whose id `card-database/filters` gives, as forceteki-client #939 asks. It reads every page of all three lists (leaders, bases and the rest);
  - the set is given by FFG's id for it. `card-database/filters` lists the sets by name, not by code, so this PR decides how to find a set's id from its code, for example from the code a printing of each set carries. forceteki-client #939 asks for one printing of each set, newest first, and caches the codes it finds; promo and Weekly Play sets have codes of their own, such as `P26` and `HMWWP`;
  - a set's original and reprint printings, without its variants;
  - each face's image URL, width and height, and the orientation FFG gives the face. A leader's faces are named as swudb's are, by their place in the answer: the printing's image is the leader side and the `reverse` image the unit side (appendix item 8). A base's `reverse` has no image;
  - strict zod validation of the fields it reads, and only those, so changes elsewhere in FFG's records don't affect it;
  - response types shared with `scripts/cardData/officialApi.ts`, which `fetch-cards` uses, so a change at FFG is fixed in one place. The shared types live under `server/`, and `officialApi.ts` imports them, since the server's build can't import from `scripts/`. The tool keeps its own HTTP layer (`SourceHttp`) for its timeout, retries and User-Agent.
- **Sideways images are turned upright** right after download, before the download is saved with its record (BE5), so the record's hash is the upright image's and the file isn't taken for a hand replacement. A face FFG calls horizontal but stores taller than wide is turned a quarter turn clockwise, as forceteki-client #939 does: SOR's and TWI's leader sides and bases are stored that way, and IC27's leader sides aren't, apart from #2's (2026-12-29). The processing stages and the orientation label read an image's shape, so the turn comes before them. A face whose orientation disagrees with the set config is reported, as a disagreement with swudb's orientations is.
- **An answer the client can't read is a problem a person has to fix,** never an empty index. It goes into the run's data problems (BE5): that set's localized images are left as they are, the other sets finish, and the run exits 1. So does a released set for which FFG doesn't list exactly the numbers from 1 to its card count in `SwuSetData` (SOR, TWI and IC27 all match). Preview sets aren't checked this way, since FFG adds their cards gradually.
- **No FFG token lookup,** since FFG's card database has no tokens. Token runs give the other locales English copies, which never replace a localized image made by hand (design §9).
- **Which commands call FFG:** `ffg`, and a `run` with a locale other than English, which reads those locales from FFG's new API, as the Python script does. `update` and `full` never do (BE7), and a `run` of English alone makes no English copies, as today. `--ffg-en-fallback` stays, for manual runs only.
- **Locale files are written conditionally:** with `If-Match` on the ETag check-exists saw, or `If-None-Match: *` for a new file, so a run never overwrites a locale file that another run changed after the check (design §6). Header-only updates too: the store's `copy` takes the same conditions as `put`, which S3's CopyObject accepts. A refused write is skipped and counted in the run summary, and the job stays green: that workflow's next run picks the file up.
- `commands/FfgCommand.ts` (`ffg`), the FFG run from design §7:
  - every locale but English; it never calls swudb, and never writes a main file or an index;
  - each locale file records the FFG image's ETag in `kb-source-etag`, and the run makes a conditional request with it, so an unchanged image costs a 304;
  - pinned cards and files made by hand are skipped, and tokens aren't covered, since FFG has none;
  - a summary for the run page and a JSON result, in the form BE7's runs use (whichever of BE7 and BE11 lands first defines it).
- **Which sets the FFG run covers:** each preview set, and each released set until FFG has published all of that set's localized images. How the run tells that a released set is complete is decided here, for example by covering it while FFG's answer for some locale lacks an image for any of its printings.

**Tests:**
- the client against recorded answers from the new API (trimmed, with no card art), including each way an answer can fail validation;
- face naming for a leader and for a two-landscape-face leader;
- a sideways leader side and base turned upright, and a landscape one left as it is;
- an unreadable answer failing the run while the other sets finish;
- a `run` with other locales reading them from FFG's new API, and a `run` of English alone making no FFG requests;
- a conditional write refused when another run changed the file after the check, counted as a skip with the job staying green;
- the FFG run's conditional requests, and its skipping of pinned and hand-made files.

**Done when** merged. The new API hasn't been tried from GitHub's runners yet (I0 tried FFG's previous one); I2's first FFG runs, which are dry runs, show whether it answers them.

### FE1: Configurable card image base URL (client)

This has no dependencies and can land first.

- `src/app/_utils/s3Utils.ts`: card image URLs (`cards/…`) read `NEXT_PUBLIC_CARD_IMAGE_BASE_URL`, defaulting to the production bucket. Other assets (`game/`, `ui/`) keep the production URL, so the staging bucket only needs card images.
- Document the variable in `.env.local.example`.

**Tests:** vitest for URLs with and without the variable.

### FE2: New page (client)

This can start immediately against a mocked response with the shape from design §12. It works for real once BE9 is deployed.

- **Data:**
  - `src/app/Unimplemented/page.tsx` fetches `/api/card-status`.
  - New response types go in `CardTypes.ts`.
  - Each card is mapped to the existing card shape (`setId` from its set and number, and type `base` when landscape), so `s3CardImageURL` and `cardImageLabel` are reused, not copied.
- **Layout:**
  - Preview sets come first as full grids, with an implemented marker and the progress line counted from the list.
  - Released sets' unimplemented cards follow.
  - Landscape tiles and hover previews use the `landscape` flag.
- **Filters:** set; status (all, implemented, or not implemented); name search.
- **Optional:** show the page only to people with the BE9 feature flag until cutover.

**Tests:** vitest for the mapping, grouping, filters and counts.

### FE3: Cleanup (client)

After cutover:
- delete `images-scripts/`;
- update the client CLAUDE.md's card-image section to point at forceteki's tool.

### I0: Spike (infra)

This can start immediately; delete the workflow afterwards.

A throwaway `.github/workflows/card-images-spike.yml`, run by hand. It:
- calls `getAllSets` and `getSetInfo` and requests a few images, printing status codes and Cloudflare headers;
- saves and restores a value in the Actions cache;
- requests an OIDC token and prints its decoded `sub` and `aud`, never the token itself;
- calls GitHub's enable-workflow API with `GITHUB_TOKEN` (`actions: write`), to see whether that resets the 60-day inactivity timer.

**Done when** the results are written into this doc and the risk table in design §16 is updated.

**Results (2026-12-07).** The spike ran as `task/card-images-spike` in forceteki-infra ([run 47888428264](https://github.com/SWU-Karabast/forceteki-infra/actions/runs/47888428264)), on pushes to that branch so it never reached `main`. Three runner VMs sampled swudb and FFG in parallel, with the tool's User-Agent (`Karabast card images (+https://github.com/SWU-Karabast/forceteki)`).

- **swudb lets the runners in.** No request on any runner was challenged (`cf-mitigated` never set) or answered with HTML. The requests went through Cloudflare's ATL, DFW and SEA data centres, and one through FRA.
  - `getAllSets` and `getSetInfo` answered 200 with JSON, with the shapes in BE3's fixtures.
  - Images answered 200, and the same images with `If-None-Match` answered 304.
  - A missing number answered 404. Images and 404s both carry `Cache-Control: max-age=14400` (4 hours), as design §3 says.
  - A burst of 40 images per runner, 4 at a time (120 in all, at about a full run's pace), took 3–7 s per runner and every request answered 200.
  - One sample at one moment can't rule out throttling later, so the risk stays in design §16, with less weight.
- **SKY is in preview.** `getAllSets` gives SKY `previewedCount` 19 and `cardCount` 267. Its Normal group lists 21 image paths, back faces included. The config then gave every set without its own limit a scan limit of 265, below 267, so `checkCardStatusIndex` would have rejected SKY's index once card 266 or 267 was revealed. Each set now has its own card count in `SwuSetData` (BE1), and SKY's is 267.
- **FFG answers the runners.** It has nothing for SKY yet (`total: 0`). For IC27 it lists 568 entries over 6 pages, variants included, so its filtering matters. The first page took 2.6–3.2 s. This was FFG's previous API, which stopped answering on 2026-12-14; the new one is first tried from the runners in I2's first FFG runs (BE11).
- **OIDC subjects.** The repo uses GitHub's default subject format (`use_immutable_subject: false`). The claims were:
  - with an environment: `sub` `repo:SWU-Karabast/forceteki-infra:environment:card-images-spike`;
  - without one: `sub` `repo:SWU-Karabast/forceteki-infra:ref:refs/heads/task/card-images-spike`;
  - `aud` `sts.amazonaws.com`, `iss` `https://token.actions.githubusercontent.com`.

  I1's trust policy can therefore match `repo:SWU-Karabast/forceteki-infra:environment:card-images-scheduled` and `…:card-images-manual` exactly.
- **Actions cache.** A cache entry can't be overwritten, so each save needs its own key (the run id and attempt), and a restore takes the newest entry by key prefix (`restore-keys`). A re-run restored the value the first attempt saved. I2's counts file must use this pattern. The spike ran on a branch, so it didn't test that scheduled runs on `main` read only `main`'s entries; GitHub's documented scoping covers that.
- **Keepalive.** `PUT /actions/workflows/{id}/enable` with `GITHUB_TOKEN` (`actions: write`) answered 204 and left the workflow active. Whether that resets the 60-day inactivity timer can't be seen from one run. If it doesn't, the fallback is the "re-enable" button, or a scheduled commit to the repo.

Once these results are merged, delete the spike branch and the `card-images-spike` environment that its run created.

### I1: CDK (infra)

This can start immediately. It must be deployed (A2) before I2 runs.

- `lib/card-images-stack.ts`, added in `bin/forceteki-infra.ts`:
  - **GitHub's OIDC provider** (`token.actions.githubusercontent.com`, audience `sts.amazonaws.com`). Import it if the account already has one.
  - **The workflow role:**
    - It trusts exactly `repo:SWU-Karabast/forceteki-infra:environment:card-images-scheduled` and `…:card-images-manual`.
    - Sessions last at most 1 hour.
    - On the **staging bucket only**, it may get, get versions and put under `cards/*`, and list and list versions with a `cards/` prefix condition.
    - It has no delete permission.
    - Production permissions come later, in I3, so nothing in the trial can touch production by mistake.
  - **The staging bucket** `karabast-data-staging`:
    - versioning on;
    - public read for objects, like production;
    - old versions expire after 90 days;
    - kept if the stack is deleted (`RETAIN`).
  - Outputs: the role ARN and the bucket name.

**Tests:** jest template assertions (`test/` in forceteki-infra) for the trust conditions, the absence of delete, and the bucket settings.

### I2: The workflows (infra)

This depends on BE7 and BE11, but drafting can start once BE2 defines the commands.

Two workflows, as in design §7 and §8. `.github/workflows/card-images.yml`, forceteki-infra's first workflow, is the swudb workflow:
- **Schedules:**
  - `37 0,6,12,18 * * *` for update runs;
  - `7 9 * * *` for the full run;
  - `github.event.schedule` tells the jobs which one fired.
- **Jobs:**
  - `check`: no credentials. It reads the counts file from the Actions cache, calls `getAllSets` with `curl`, and compares the counts with `jq`. It hands its `getAllSets` answer to `update` as a job output, so the update job doesn't ask again (BE7).
  - `update`: runs only when the check finds a change.
  - `full`: runs on the full-run schedule and on manual runs.
  - `update` and `full` share one concurrency group.
- **Manual runs:** `workflow_dispatch` inputs are a mode choice plus sets, dry run, re-check all, rebuild index and restore time. They pass to the tool through environment variables.
- **Credentials:** environments `card-images-scheduled` / `card-images-manual`, with AWS access through OIDC.
- **Keepalive** step.
- **Discord alerts,** with the webhook stored as an environment secret:
  - a failed job (a data disagreement, a broken run). GitHub emails a failed scheduled run only to whoever created the workflow or last changed its schedule, so Discord is how the team hears of it;
  - the per-card problems of a run that succeeded (BE7).
- **Third-party actions** pinned to commit SHAs.
- **Repository variables:**
  - which forceteki ref to run (`main`, or a reviewed tag; design §8);
  - the target bucket (staging during the trial);
  - the role ARN.
- **First runs** are dry runs.

`.github/workflows/card-images-ffg.yml` is the FFG workflow:
- a daily schedule, `7 10 * * *`, and manual runs with sets and dry run as inputs;
- one job that runs `ffg` (BE11), in a concurrency group of its own;
- first runs are dry runs, which also show whether FFG's new API answers GitHub's runners (BE11);
- the same environments, variables and Discord alerts as the swudb workflow. The keepalive and alert steps are shared through a composite action in the repo, not copied;
- **the off switch:** when FFG's answers can't be read, only this workflow fails. Disabling it in GitHub stops it until the client is fixed, and enabling it again turns it back on.

### I3: Point the workflows at production (infra)

At cutover:
- add production bucket permissions to the role (same shape as staging);
- switch the target bucket variable to `karabast-data`;
- turn off dry run.

## 3. Admin tasks (not PRs)

- **A1. GitHub (forceteki-infra admins):**
  - limit write access to forceteki-infra to the people who should be able to start runs, since that access is the allowlist;
  - create the two environments, deploy from `main` only, with admin bypass off, and no required reviewers (second-admin sign-off stays off for now);
  - add the Discord webhook secret and the variables;
  - confirm that `main` requires a reviewed PR in both forceteki-infra and forceteki, since the workflow lives in one and runs code from the other.
- **A2. Deploy I1** with `cdk deploy`, using SSO credentials as usual.
- **A3. Production bucket versioning, at cutover, only if adopted** (an open decision, design §17). Turn on versioning, and add a lifecycle rule that expires old versions across the whole bucket:

  ```
  aws s3api get-bucket-versioning --bucket karabast-data
  aws s3api put-bucket-versioning --bucket karabast-data --versioning-configuration Status=Enabled
  aws s3api get-bucket-lifecycle-configuration --bucket karabast-data
  aws s3api put-bucket-lifecycle-configuration --bucket karabast-data --lifecycle-configuration file://lifecycle.json
  ```

  `put-bucket-lifecycle-configuration` replaces every existing rule. Put any rules the `get` returned into `lifecycle.json` alongside the new one:

  ```
  { "ID": "expire-old-versions", "Status": "Enabled",
    "Filter": {}, "NoncurrentVersionExpiration": { "NoncurrentDays": 90 } }
  ```

- **A4. Wiki pages, before cutover,** when the Python script's README stops applying (design §14):
  - forceteki's wiki, "Card images": what the tool does; labels, pins and corrections made by hand; localized token images made by hand (design §9); adding a set (its card count in `SwuSetData`, with the set added last in `SwuSetId`, whose order decides a card's newest printing);
  - forceteki-infra's wiki, "Card image workflows": running each workflow by hand, what each Discord alert means and what to do about it, and switching the FFG workflow off and on.

  The option list stays in `npm run card-images -- --help`, so the wiki doesn't drift from the code.

## 4. Trial and cutover

**Gate 1: stage 1 checks pass on the local S3** (design §11):
- the behavior inventory specs;
- the comparison with the Python output (paths, dimensions, similarity above the calibrated threshold);
- discovery parity;
- index parity.

**Gate 2: the trial in the staging bucket** (design §11 stage 2):
1. A full upload of every set.
2. A clean bucket-against-bucket comparison.
3. A few days of the workflow on its real schedule against staging without failures.
4. The site reviewed with a dev server (`CARD_IMAGE_INDEX_BASE_URL`) and a dev client (`NEXT_PUBLIC_CARD_IMAGE_BASE_URL`) pointed at staging.

**Gate 3: the cutover runbook,** with one owner. Each step says how to undo it.

| Step | Undo |
|---|---|
| 1. Announce a freeze on manual Python runs | — |
| 2. A3, if versioning is adopted: turn it on for `karabast-data`, with the lifecycle rule | Versioning can be suspended, not removed |
| 3. `run --to check-exists` against production: only re-encoded images should differ | — |
| 4. Re-upload every set with labels, using the new tool | With versioning, `restore --before <cutover time>` per set. Without it, re-upload with the Python script from its local cache |
| 5. `rebuild-index` for each preview set | Delete the index; the server keeps its last good copy |
| 6. I3: point the workflow at production, dry run for a few days, then live | Disable the workflow |
| 7. Show the new page to everyone: turn the flag on for all, or remove it | Turn the flag off |
| 8. FE3 and BE10: retire the Python script and the old endpoint | Revert the PRs |

## 5. Notes for implementers

- **Repo conventions:** enums for every bounded string (locale, format, size, source, command, stage, upload status). One shared definition each for keys, labels and index checks. The client reuses `s3CardImageURL`.
- **Labels on copies:** CopyObject with metadata replaced drops every label it isn't sent, so `pin`, `unpin` and header updates always send the full set.
- **Card names** in labels are URI-encoded (S3 metadata is ASCII-only).
- **Dimensions** must match Python's `int()` truncation exactly, or every file counts as changed.
- **No card art in fixtures.** Specs generate their images; real images are used only by the comparison tools at run time.
- **Local S3:** S3Mock 5.2.3 passes the store contract (conditional writes, versioning, paged listings, copies) except one case: it ignores a copy of an earlier version onto its own key, which is how `restore` brings a version back. `restore` is checked against the in-memory store and in the trial.
- **Sets in preview:** SKY is, since #3238. When none is:
  - run the tool with `--set`, which treats the named sets as if they were in preview;
  - specs use a test set catalog (`ISetCatalog`), as `DeckValidator` specs already can, so they don't depend on which sets are in preview.
- **Cost:**
  - The staging bucket holds a few gigabytes of copies, a few cents a month.
  - GitHub Actions is free for public repos, and S3 request costs are negligible.
  - There are no new recurring costs worth budgeting.
- **Security:**
  - No long-lived AWS keys in GitHub.
  - Third-party actions are pinned to SHAs, and dispatch inputs go through environment variables.
  - Only people with write access to forceteki-infra can start a run, the environments only allow `main`, and the role has no delete.

## 6. Open items, settled during the work

- Whether to turn on S3 versioning for `karabast-data` (design §17). A3, two runbook steps and `restore` on production depend on it.
- The similarity threshold: calibrate it in BE8.
- Whether to gate the new page with a feature flag. We recommend it, for the trial and cutover.
- Whether the workflow runs forceteki's `main` or a reviewed tag (design §8).
- How the FFG client finds a set's FFG id from its code, which released sets the FFG run covers, and how it tells that FFG has published all of a set's localized images (BE11).
- Whether FFG's new API answers GitHub's runners. I2's first FFG runs, which are dry runs, show it (BE11).
- Where hand-made localized token images come from, and who makes them (design §9).
- `santiagovazquez/include-last-update-to-unimplemented-cards` (May 2026) adds a last-updated time to `get-unimplemented`, which BE10 removes. Check with its author before that branch is closed.

## Appendix: behavior inventory

Each item becomes at least one named spec in BE3–BE5, and the FFG items (7–9 and 12) again in BE11. Items marked "change" are the deliberate differences from the Python script.

1. English images come from `swudb.com/images/cards/{SET}/{NNN}.png` with 3-digit numbers.
2. TS26 tries 2-digit numbers, then 1-digit; files are always saved with 3 digits.
3. Leader candidates (numbers up to 30, plus each set's extra leaders) try `-portrait`, then `-back`.
4. For a leader, that face is saved as `NNN` and the regular image as `NNN-base`.
5. Two-landscape-face leaders (TWI #17) are saved as `NNN-base` and `NNN-base2`, never `NNN`.
6. Existing downloads are skipped unless `--overwrite-downloads` is set.
7. FFG index: a set's printings in a locale, from FFG's new card database (design §3), which forceteki-client #939 moves the script to: its original and reprint printings, without its variants.
8. FFG leaders' faces are saved under swudb's names (items 4 and 5): the printing's image is the leader side and its `reverse` image the unit side. A landscape face FFG stores portrait is turned a quarter turn clockwise before processing (SOR's and TWI's leader sides and bases, and IC27 #2's leader side, 2026-12-29), as #939 does. **Change:** a face whose orientation in FFG's answer disagrees with the set config is reported.
9. `--ffg-en-fallback` fills English gaps from FFG English. **Change:** not for tokens, which FFG's card database doesn't have, and never in a scheduled run.
10. Standard variants: longest side 400 and 200 px, Lanczos, unsharp mask (1, 50, 10), WebP quality 90.
11. Truncated variants come from standard large. Landscape and too-short images are skipped; the top 255 px and bottom 32 px are joined, resized to 180 and 100 px, and not sharpened.
12. Tokens: swudb `T{SET}/{id}.png`, retrying without the `T` prefix. **Change:** then `{SET}/{id}.png`, where IC27 keeps its tokens. **Change:** no FFG lookup, since FFG's card database has no tokens; the other locales get English copies, which never replace a localized image made by hand (design §9). Standard 400 px sharpened, truncated 180 px; keys under `cards/_tokens/`.
13. Fallback copies the English image into each locale that lacks it. **Change:** labels let English copies refresh when the English image changes.
14. `--strict-locales` exits with code 3 when any locale would get an English copy.
15. Upload check: a missing object is new; an MD5 or multipart mismatch is changed; a Cache-Control mismatch is header-only; otherwise up to date; an error is check-failed.
16. Header-only updates use CopyObject with metadata replaced. **Change:** labels are sent again.
17. Cache-Control: `public, max-age=604800, immutable` for preview sets, and `public, max-age=31536000, immutable` otherwise.
18. HTTP: 3 attempts, 1–3 s pauses, 5xx, network errors and timeouts retried, 10 s timeout. **Change:** every request is retried; the script fetches swudb card images only once.
19. `--set A,B` runs sets one after another. `--locales` takes `all` or a list, and puts `en` first.
20. `--from` / `--to` select stages; `--from` after `--to` exits with code 2.
21. Probing stops at a set's scan limit; an extra leader beyond it is an error. **Change:** the limit is the set's card count from `SwuSetData`, not the script's own table (265 with exceptions for some sets, until forceteki-client #939 gives each set its count), and `--max-attempts` can lower it but not raise it.
22. AWS credentials are checked before any write, with `aws sso login` offered on an expired token unless `--no-auto-login` is set.
23. `--dry-run` plans uploads but writes nothing.
