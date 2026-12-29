# Unimplemented page automation

**Status:** approved · **Date:** 2026-12-05 · **Repos:** forceteki, forceteki-client, forceteki-infra · **Plan:** [unimplemented-page-automation-plan.md](unimplemented-page-automation-plan.md)

## Summary

During preview season the Unimplemented page goes stale. It also lists only cards that are not implemented, so players can't tell "already implemented" apart from "not on the server yet". We propose:

1. **Two scheduled GitHub Actions workflows, hosted in forceteki-infra.**
   - The swudb workflow handles English images. Every six hours, an update run first asks swudb whether any set has new cards. That is one request, and the run stops there unless something changed. When something did, it processes just the new cards. Once a day at 4 AM US Eastern, a full run re-checks every image in each preview set.
   - The FFG workflow handles localized images. Once a day, an FFG run picks up the images FFG has published in its card database. It is a workflow of its own so that a problem with FFG never holds up English images, and so that it can be switched off by itself.
   - Every run uploads our image variants to S3 with a few labels on each file. The swudb workflow's runs also keep a small index of each set up to date.

   People with write access to forceteki-infra can also start a run by hand from GitHub.
2. **A card-status endpoint on the game server.** It reads each set's index when the page asks for it, checks the index before using it, and joins it with the server's card data. The page then shows every revealed card in a preview set as implemented or not implemented, with no deploy needed for new reveals.
3. **One image pipeline, in TypeScript.** `images-scripts/process_cards.py` (client repo) is ported into forceteki as a command-line tool that the workflow runs. Developers can still run it locally for manual corrections. The port is validated against the Python output, first against a local S3 and then in a second S3 bucket alongside production. Only then is the Python script retired.
4. **Nothing that can get permanently out of sync.** The images and their labels are the only source of truth. The index is a cache that any run can rebuild, the server never uses an index that fails its checks, and S3 versioning, if adopted (section 17), allows rollback.

**Why GitHub Actions and not the game node:** swudb's Cloudflare already throttles some of the game node's deck-list requests. Scanning from the same IP would compete with those requests, and with deck imports in general. Moving the work off the game node also keeps image processing, a native image library and image-bucket write access away from the server. Section 13 covers the game-node design we considered.

## 1. Background

**The page today.** The client calls `GET /api/get-unimplemented`, which returns every card in the server's built-in card data whose `implemented` flag is false, across all sets (`DeckValidator.getUnimplementedCards`). The client builds image URLs from `setId` alone, and uses the card type only to lay out bases as landscape tiles.

**Why it goes stale.** A preview card reaches the page only when someone adds it as a mock (`card-data/mocks/`, formerly `scripts/mockdata.js`) and we deploy. There have been about 30 mock card PRs since late August across the HMW and IC27 preview seasons. Cards revealed since the last deploy are missing, and implemented cards are never listed, so a missing card is ambiguous.

**Images today.** `process_cards.py` is run by hand. It:

- downloads English images from swudb and localized images from the FFG card API,
- makes four WebP variants per image (standard 400 px and 200 px, truncated 180 px and 100 px),
- copies the English image into any locale FFG hasn't published yet, because the client assumes every locale's image exists,
- uploads to `karabast-data/cards/{SET}/{locale}/…`, skipping files whose MD5 matches the S3 ETag.

It carries per-set special cases (TS26's non-standard swudb file numbers, IBH's leader at #53, TWI #17's two landscape faces, per-set scan limits). Its skip logic depends on a local disk cache. It was written for FFG's previous card API, which stopped answering on 2026-12-14 (section 3). forceteki-client #939 moves it to the new one, so its localized output can still be compared with the port's (section 11). #939 also lets a card be pinned after a hand correction, with this design's `kb-pinned` label (section 9), so that the script leaves it alone. Ten cards were pinned on production this way in December 2026, for errors in FFG's images.

## 2. Goals and non-goals

Goals:

- Newly revealed preview cards appear on the page within about six hours, without a deploy.
- The page shows every revealed card in a preview set with its implementation status.
- One image pipeline that behaves like the Python script and still runs locally.
- No work on the game node beyond reading a small index.
- Only people with write access to forceteki-infra can start a run by hand.
- No shared state that a failed write or a mistake can leave permanently inconsistent.
- Every token has images in every locale. FFG's card database has no tokens, so for now a new token's localized images are made by hand (section 9).

Non-goals:

- Generating mock card data automatically. Card data that feeds the engine stays hand-reviewed.
- Automating token runs. A token run names its tokens by hand, mapping swudb's number (`T01`) to the token's id. The ids are also in the card data's token definitions (`card-data/patches/tokens.ts`), so this could be automated later.
- Changing how implementation status is computed. It still changes only when a deploy ships the implementation, which is correct.

## 3. What swudb and FFG offer

**Images** live at `swudb.com/images/cards/{SET}/{NNN}.png`, with `-portrait` / `-back` files for leaders. They sit behind Cloudflare and carry `ETag` and `Last-Modified`, so unchanged images can be re-checked with cheap 304 responses. swudb tells caches to keep a 404 for 4 hours.

**A JSON API.** swudb's own pages use a JSON API. Its maintainers gave us permission in December 2026 to use it for this, at the volumes in section 7, although swudb's robots.txt disallows `/api/` to automated clients in general. On 2026-11-08 it answered from a home connection without logging in:

- `GET /api/card/getAllSets` lists every set with its code, release date, `previewedCount`, and `cardCount`, the printed set size. For IC27, `cardCount` is 194. HMW's `cardCount` is null. SKY's (267) was already there on 2026-12-07, when only 19 of its cards had been previewed. `previewedCount` counts every printing, variants included (568 for IC27).
- `POST /api/card/getSetInfo`, with body `{"expansionAbbreviation": "IC27", "fullSet": false}`, returns every revealed printing in groups named Normal, Hyperspace, Hyperfoil, Showcase and Promo. Each printing has `cardName` (title only, no subtitle), `cardNumber` (a string: `"001"`, or `"T01"` for a token), `frontImagePath`, `backImagePath`, `isFrontPortrait` and `isBackPortrait`.
- For IC27 the Normal group held cards 1–194 plus the tokens T01 and T02, whose images are in the set's own folder (`/cards/IC27/T01.png`) rather than a separate `TIC27` folder as for older sets. Variants are numbered above that: Hyperspace 195–217, Showcase 559–566.

One request per set therefore tells us every revealed card, its name, both image paths, and each face's orientation. Leaders, bases and two-landscape-face leaders are recognisable without per-set configuration. The API is neither documented nor versioned, and although we can raise a change with swudb's maintainers, the workflow can't wait for an answer. So the workflow:

- validates the response shape strictly;
- when a call fails or the shape changes, reports a clear error that says which call failed or which field changed, in the run summary and on Discord;
- falls back to probing image URLs, the way the Python script does, so reveals are still picked up until the tool is fixed.

**Checked from GitHub's runners on 2026-12-07** (plan I0): Cloudflare let them through as it does a home connection. The API answered JSON, images answered 200 and then 304 to conditional requests, and a burst of 40 images per runner, 4 at a time, was never challenged or throttled.

**FFG's card database** is where localized images come from. FFG replaced its card API in December 2026: the previous one, at `admin.starwarsunlimited.com`, stopped answering on 2026-12-14. On 2026-12-29 the new one answered without logging in:

- `GET back.starwarsunlimited.com/api/card-database/cards`, with a locale, a set, the printing type `all` and the Standard variant type (FFG's ids for the set and the variant type come from `card-database/filters`), returns the set's original and reprint printings in three separately paged lists: leaders, bases and the rest. A page holds up to 1,000 printings, so one request per locale covers a set.
- Each printing has its card number, its printing type (original, reprint or variant), and for each face its orientation (horizontal or vertical) and its image in that locale, with the image's width and height. The image is a PNG of about 1 MB on `cdn.svc.asmodee.net`, which carries an `ETag` and answers a conditional request with 304. A leader's other face is the image under `reverse`; a base's `reverse` has no image.
- An image isn't always stored the way its face is printed. SOR's and TWI's leader sides and bases are stored portrait, turned a quarter turn anticlockwise, while IC27's leader sides are stored landscape, apart from #2's. The width and height show which.
- A set's own cards are its original and reprint printings; every other treatment (Hyperspace, Showcase, foils, promos) is a variant printing. For IC27 in French, 102 of its 194 cards are originals and the rest reprints.
- It has no tokens: its card types are leader, base, unit, upgrade and event. The card data defines its tokens by hand for the same reason (`card-data/patches/tokens.ts`).
- FFG enters a set's cards gradually during its previews. On 2026-12-29 it listed two of SKY's leaders.

FFG changed its API twice in December 2026: it replaced the API, then stopped serving the text fields the card data had read. It may change again without notice, so the FFG run (section 7) validates FFG's answers strictly, and when it can't read them it fails on its own, without holding up English images. The card data build (`npm run fetch-cards`) reads the same API, and the two share its response types, so one fix covers both.

## 4. Configuration

- **Which sets are in preview.** A set is in preview when its `releaseStage` in `server/utils/deck/SwuSetData.ts` is `Next` or `Future`. The tool reads that file directly, so there is one source of truth.
- **Each set's card count** is entered in `SwuSetData` when the set is added. It's printed on every card, so it is known from the first preview, and the field is required, so a set can't be added without it. The probing fallback stops there, and an index may not list a card above it. The Python script instead keeps its own table of limits, updated by hand: 265 unless a set has its own. forceteki-client #921 gave SKY its 267, and #939 gives every set its exact count.
  - swudb's `cardCount` isn't enough on its own, since it can stay null for a set's whole life, as HMW's has. FFG enters a set's cards only gradually during its previews, so it can't give the count early either.
  - Every update and full run checks our count against swudb's `cardCount`, and against the cards swudb reveals. If they disagree, the job fails, though the run's other sets still finish. One of the two is wrong, and only a person can tell which, so the failure is posted to Discord (section 7). If swudb leaves the count out, there is nothing to compare.
  - If swudb's count is the wrong one, the job keeps failing until swudb corrects it. Nothing lets us accept a wrong swudb count yet; it would take a PR either way, so one is added only if it's needed.
- **Per-set config table** in forceteki, for the other things the Python script hardcodes today: extra leader numbers, landscape-double leaders, swudb number widths. With API discovery these are needed only for the probing fallback and for backfills of old sets.
- **Cache headers** follow the release stage, as the script's `PREVIEW_SETS` list does today: 1 week while in preview, 1 year once Released. When a set becomes Released, the next run rewrites its headers in place.
- **The index** is uploaded with `Cache-Control: no-cache`, so readers re-check it with its ETag instead of trusting a stale copy.

## 5. Image pipeline (TypeScript port)

- **Location.**
  - The tool lives in `server/scripts/cardImages/`, so its specs run in the non-game group, and runs with ts-node like `validate-cards`. It takes the Python script's options: `--set`, `--locales`, `--from` / `--to`, `--dry-run`, `--bucket`, `--tokens`, `--ffg-en-fallback`, `--strict-locales`, `--overwrite-downloads` and the tuning flags. A new S3 endpoint option lets it target a local S3 for testing (section 11).
  - The definitions of the index and the file labels live in `server/utils/cardImages/`, so the server can read and check the index.
  - sharp, the image library, is a devDependency imported only by the tool. The server never loads it, and the Docker image's runtime stage installs production dependencies only.
- **Kept exactly as today:**
  - the S3 key layout and file names, including the leader naming convention and `-base2`,
  - FFG's leader faces saved under swudb's names,
  - token mode (without FFG's token lookup, below) and dry-run,
  - the retry policy, now applied to every request (the script fetches swudb card images only once),
  - the upload check: new, changed, header-only or up to date, including multipart ETags.
- **Output.** Pillow and libvips never produce identical bytes, so the target is visual equivalence, checked in section 11. To stay close, the port applies Pillow's unsharp mask itself on raw pixels, ported from Pillow's C code and matching it byte for byte, instead of libvips' different sharpen operation. It drops PNG transparency the way the Python loader does.
- **One deliberate improvement.** Each locale file's label records whether it is FFG's image or an English copy. Today an English copy is never refreshed when the English image improves. With the label, copies are refreshed, and a real FFG image is still never overwritten.
- **FFG's new card database.** The port reads FFG's new API (section 3): a set's original and reprint printings. A leader's faces are named as swudb's are, by their place in FFG's answer, and a landscape face stored sideways is turned upright before it is processed, as the script does once forceteki-client #939 moves it to the new API. There is no token lookup, since FFG's card database has no tokens.

## 6. Where the state lives

Only the images are a source of truth. Everything else can be rebuilt from them.

**The images and their labels.** Each card has 20 image files: 5 languages × standard/truncated × large/small. Each file carries S3 object metadata: small key-value labels stored with the file and saved in the same upload as the image, so a file and its labels always match.

- The card's **main file** is its English full-size image, `cards/{SET}/en/standard/large/{NNN}.webp`. It carries the card's facts:
  - the source (swudb, FFG's English image, or a manual correction),
  - the version of swudb's image it was made from (swudb's ETag),
  - the card name,
  - the orientation of each face,
  - whether the card is pinned after a hand correction.
- The other files carry a smaller label, such as whether a French file is FFG's image or an English copy.
- Each card's files are uploaded with the main file last. If a run stops partway, the main file still shows the old version, or doesn't exist yet, so the next run redoes the card.
- A main file without labels, for example one uploaded by hand in the AWS console, is treated as unprocessed. A locale file without labels is left alone unless it is byte-identical to the English image.

**The index.** One small file per set, `cards/{SET}/index.json`, summarizes every main file's labels, so the server reads one file instead of ~200. It is a cache: anything in it can be rebuilt from the images. For each card it also records `mainFileModified`, the time S3 last wrote the main file as of the last check. That lets a run spot an out-of-date entry without opening the file.

```
{ "set": "IC27", "cards": {
    "22": { "name": "Moff Gideon", "orientation": "portrait", "pinned": false,
            "sourceEtag": "1dd5db4560986e5", "mainFileModified": "2026-11-09T17:18:40Z" }
} }
```

**Keeping the index current.** Every run that writes images does this: an update run that found changes, a full run, or a local run. An update run that finds nothing new stops before it touches the index.

1. **Load the index** (1 request). If it's missing or fails its checks, rebuild it.
2. **Catch up.** List the set's main-file folder: 1 request per 1,000 files, returning names and timestamps but no image data.
   - For each main file that's newer than its entry, or has no entry, read that one file's labels (1 small request) and update the entry.
   - On a quiet day that's zero files. This step is how a run learns about other runs' work, including pins.
3. **Do the run's work** (section 7), uploading each changed card main file last.
4. **Catch up again, then save.** Repeat step 2, so the index includes this run's uploads and anyone else's, and write the index back only if something changed. An unchanged index keeps the server's conditional requests answering "not modified".

A **full rebuild** happens only when the index is missing, fails its checks, or someone asks for one. It reads the labels of every main file: about 200 small requests for a full set, a few seconds, and no image downloads.

**Several writers.** Anyone with access can write any set, from the workflow or from a local run.

- Overlapping runs don't lose each other's cards, because each catches up just before saving. Anything that still slips through is fixed by the next run's catch-up.
- The locale files have two writers: the swudb workflow writes English copies there, and the FFG run writes FFG's images. An FFG image replaces a copy, but a copy never replaces an FFG image, and a run writes a locale file, header-only updates included, only if it is still as the run checked it (`If-Match`, or `If-None-Match: *` for a new file). A write refused this way is skipped and counted in the run's summary, without failing the job, and that workflow's next run picks the file up. So whichever run comes first, the FFG image ends up in place, and the two workflows don't need to wait for each other.
- The remaining collision: two runs processing the same card at the same moment from different sources, such as a hand correction during a scheduled run, can leave that card with a mix of both runs' files.
  - A `verify` command checks that each card's files have matching labels and lists any that don't. Re-running the card fixes it.
  - If we'd rather prevent this than detect it, a short per-set lock would do it. A run would create a lock file in S3 with a conditional write, hold it only while writing, and the lock would expire on its own if the run crashed. It limits when people can write, not who. We suggest starting without it.

## 7. The scheduled workflows

**Where they live.** In forceteki-infra. Each checks out forceteki, installs its dependencies, and runs the tool. Section 8 explains why they live in the infra repo.

There are two workflows. The swudb workflow has two kinds of run, update runs and full runs, and never calls FFG. The FFG workflow has one, the FFG run, and never calls swudb. They are separate so that each one's status means one thing, so that a problem with FFG can't hold up English images or the update runs' saved counts, and so that the FFG workflow can be switched off by itself.

**1. Update run: new cards only.** It runs every six hours, as two jobs. The first is a check that needs no AWS credentials, no forceteki checkout and no package install; a few lines of `curl` and `jq` do it. The second, the update job, runs only if the check finds a change.

The check:

1. Read the per-set counts saved by the last successful run from GitHub Actions' cache, a small file GitHub stores for the workflow. No S3 is involved.
2. Make one request to swudb's `getAllSets`, and compare each set's `previewedCount` with the saved value.
3. If nothing changed, stop. That costs one request to swudb, none to our bucket, and a few seconds of runner time.
4. If a count changed, or there are no saved counts, start the update job for the sets that changed.

The update job:

1. Load the index and catch it up (section 6).
2. Call `getSetInfo` to list the revealed cards, and compare the list with the index. If the response fails validation, probe numbers 1 to the set's card count instead. If swudb reveals a card above that count, or publishes a different count, the job fails (section 4).
3. Download and process only the new cards: four variants per language, with English copies for the other languages, uploaded with labels, main file last. A copy never replaces an image from FFG or one made by hand. Existing images are not re-checked.
4. Catch up the index again, and save it if anything changed.
5. Save the new count only after every new card has been processed. If the job fails, or a card is listed before its image is up, the old count stays and the next update run retries.

The saved counts aren't a source of truth. If they're lost or wrong, the next check starts an update, or the next full run does the work and saves them again. The worst case is a reveal waiting until the next full run. GitHub only lets runs on `main` write the cache that scheduled runs read.

A count also rises when swudb adds a variant or a promo printing to any set. That starts an update job that finds nothing to do and just saves the new count.

**2. Full run.** It runs once a day, and for manual runs. For each preview set:

1. Load the index and catch it up (section 6).
2. Call `getSetInfo` to list the revealed cards, with the same fallback and the same set-size checks.
3. Re-check each revealed card's images with conditional GETs, using the versions recorded in the index. An unchanged image costs a 304; a new or changed one is downloaded. Pinned cards are skipped.
4. Process the changed cards, as in an update run.
5. Catch up the index again, save it if anything changed, and save the current counts for the update runs' checks.

Full runs don't depend on the saved counts, so they also catch what the checks can't see: an image swapped for a better one, or a corrected name.

**3. FFG run: localized images.** It runs once a day in the FFG workflow, and for manual runs. It writes only locale files: never a main file, and never an index. For each set it covers:

1. Ask FFG's card database for the set's printings in each locale other than English (section 3).
2. Check each answer strictly. An answer that doesn't match, or, for a released set, one that doesn't list exactly the card numbers from 1 to the set's card count (section 4), is a problem a person has to fix: that set's localized images are left as they are, and the job fails once the other sets have finished. A preview set isn't held to its count, since FFG adds its cards gradually.
3. For each card FFG has an image for, compare it with the locale file in S3. The file's labels record the `ETag` of the FFG image it was made from, so an unchanged image costs one conditional request, answered with 304. Pinned cards and files made by hand are skipped.
4. Process and upload the new and changed images, labelled as FFG's. They replace English copies.

It covers each preview set, and each released set until FFG has published all of that set's localized images, since FFG publishes most of them around release. How it tells that a released set is complete is settled in plan BE11.

**Each workflow keeps its own failures.** When FFG's answers can't be read, only the FFG job fails: English images are unaffected, and the other locales keep their English copies. Disabling the FFG workflow in GitHub stops it until its client is fixed, and enabling it again picks up whatever FFG published in the meantime.

**Every run that writes** posts a summary of new, changed, failed and pinned cards to the run's page.

**Alerts go to the existing Discord error channel,** with the webhook stored as an environment secret.
- **A card that fails doesn't fail the job.** The run finishes the other cards, and the next run retries the failed one, so the job stays green and posts the card's problem to Discord. A flaky image doesn't turn every run red.
- **A failed job** is posted too: our data disagreeing with swudb's, an FFG answer the FFG run can't read, or a run that broke. GitHub emails a failed scheduled run only to whoever created the workflow or last changed its schedule, so Discord is how the team hears of it.

**Manual runs** use `workflow_dispatch`, in either workflow. Its inputs are a fixed list of choices and booleans: in the swudb workflow sets, dry run, re-check all images, rebuild the index and restore; in the FFG workflow sets and dry run. They are passed to the tool through environment variables, never pasted into shell commands, which guards against script injection.

**Schedule.**

- **Update runs** every six hours, at 00:37, 06:37, 12:37 and 18:37 UTC. In Eastern Standard Time that is 7:37 PM, 1:37 AM, 7:37 AM and 1:37 PM.
- **The full run** once a day at 09:07 UTC, which is 4:07 AM Eastern Standard Time.
- **The FFG run** once a day at 10:07 UTC, an hour after the full run.
- **Daylight saving.** GitHub's schedules are UTC-only and ignore daylight saving, so from March to November every run lands an hour later in Eastern time.
- **Delays.** GitHub can delay scheduled runs, and drop some under load, especially at the start of every hour; hence the odd minutes. A late or dropped run is caught up by the next one.
- **Keepalive.** In a public repository, GitHub switches scheduled workflows off after 60 days without repository activity, and forceteki-infra changes rarely. Each workflow therefore includes a step that keeps itself enabled through GitHub's API. A workflow someone has disabled stays disabled, since it doesn't run. The spike showed that `GITHUB_TOKEN` can make that call (204). Whether it resets the 60-day timer can't be seen from one run, so the first quiet stretch will show it.

**Request budget.**

- A quiet day costs swudb four small API calls from the update runs' checks, plus the full run.
- The full run makes two or three API calls plus one conditional request per revealed card image, about 200 for a full set.
- An update job adds one API call plus the new images, and only when something was revealed.
- A run asks `getAllSets` at most once, however many sets it covers, and an update job uses its check's answer instead of asking again.
- That is what we told swudb's maintainers: `getAllSets` about five times a day, `getSetInfo` about once a day per preview set plus once per update job, and images only by conditional request. The FFG run sends swudb nothing.
- The FFG run asks FFG's card database once per set and locale, a few megabytes each, and makes one conditional request per image FFG has, answered with 304 unless the image changed.
- All requests go out at low concurrency, with the User-Agent `Karabast card images (+https://github.com/SWU-Karabast/forceteki)`.
- Our bucket is touched only by the workflows' runs and by local runs.

**One write at a time.** Update jobs and full runs share one concurrency group with `cancel-in-progress: false`. At most one runs and one waits, and a newer queued run replaces the waiting one. An update cancelled this way is retried by the next update run, because its count was never saved. The check writes nothing, so it stays outside the group. The FFG run has a group of its own, so it never displaces a waiting swudb run. It may run alongside one, since the rules for the locale files they share don't depend on the order of their writes (section 6).

**AWS access** goes through GitHub's OpenID Connect, so no long-lived AWS keys are stored in GitHub. The role, defined in forceteki-infra's CDK:

- trusts only tokens from forceteki-infra's two card-image environments (section 8), audience `sts.amazonaws.com`,
- may read, list and put objects under `karabast-data/cards/*`; listing also makes a missing key answer 404 instead of 403,
- may read old object versions, so it can restore them,
- has no delete permission, and its sessions last at most 1 hour.

## 8. Who can run it

**GitHub's rules** (verified against the GitHub Actions docs):

- Anyone with write access to a repo can start a `workflow_dispatch` run from the web UI, the CLI or the API.
- They can pick any branch, which runs that branch's copy of the workflow file.
- GitHub has no setting that limits manual runs to named people.

So the restriction comes from where the workflow lives and from what a run is allowed to do:

1. **The workflows live in forceteki-infra, and access to that repo is the allowlist.** Only people with write access to forceteki-infra can start a run, so who can run it is managed through that repo's collaborators. Fewer people have write access there than to forceteki.
2. **Two environments, usable only from `main`.**
   - Scheduled runs (update, full and FFG) use `card-images-scheduled`, and manual runs use `card-images-manual`. Each workflow picks one by event type. The update runs' check needs no credentials and uses neither.
   - Both environments' deployment-branch rules allow only `main`.
   - Only repository admins can configure environments, and "Allow administrators to bypass configured protection rules" is turned off.
3. **AWS trusts only those two environments.** The role's trust policy matches their OIDC subjects exactly, for example `repo:SWU-Karabast/forceteki-infra:environment:card-images-manual`. A run from another branch, from a fork, or from a workflow that doesn't use the environments can't get credentials, so it can't touch our images.
4. **Second-admin sign-off is not turned on, but can be.**
   - Required reviewers on `card-images-manual` (up to 6 people or teams), with "Prevent self-review" on, would make every manual run wait for approval from a different admin.
   - With few admins that could hold up an urgent fix, so it stays off for now.
   - Scheduled runs use the other environment, so turning it on later is a settings change that leaves them unaffected, not a code change.

**What this does not stop:**

- Anyone with write access to forceteki-infra can run arbitrary code on GitHub's runners by pushing a workflow to a branch. Such a run could send requests to swudb, but it gets no AWS credentials.
- The workflow runs whatever is on forceteki's `main`. Anyone who can merge to forceteki therefore controls what it executes, and forceteki's PR review still protects the pipeline. To remove that dependency, the workflow could run a reviewed tag of forceteki instead, at the cost of bumping the tag by hand.
- Who has write access to forceteki-infra, and who can merge to forceteki, therefore remain the real boundaries.

**Options we didn't choose:**

- **Hosting the workflow in forceteki.** More people have write access there, so it would need an allowlist of named people checked inside the workflow (`github.triggering_actor`).
- **An allowlist inside the workflow.** It isn't needed while write access to forceteki-infra is limited to the people who should be able to run it.
- **Required reviewers on a single environment.** Protection rules apply to every job that uses the environment, so scheduled runs would also wait for approval.

**Two notes:**

- Environment protection rules are ignored if a public repo is made private on the free plan. forceteki-infra is public today.
- GitHub gives repositories created after July 15, 2026 a different default OIDC subject format. Ours are older, and the spike confirmed the default format: `repo:SWU-Karabast/forceteki-infra:environment:<name>`.

## 9. Running it locally

The tool works on a developer's machine the way the Python script does, for backfills and manual corrections.

- **Same stages and flags.** It keeps a local working directory of downloads and processed files. To correct an image, replace the downloaded file by hand and re-run from `resize`, as you would today.
- **Direct uploads, as today.** A local run writes straight to S3, adds the same labels, and keeps the index current with the same steps as the workflow (section 6).
- **Credentials.** It uses the developer's AWS SSO sign-in. It keeps the Python script's start-up check: confirm the identity, and offer `aws sso login` if the token has expired.
- **Pinning.** `--pin` marks a hand-corrected card in its labels, and scheduled runs leave pinned cards alone until someone runs `--unpin`. Every run summary lists the pinned cards, so none are forgotten.
- **New commands:**
  - `verify` checks that each card's files have matching labels,
  - `rebuild-index` rebuilds a set's index from the images,
  - `restore` copies back the last versions from before a given time, for one card or a whole set (section 10).
- **Localized token images by hand.** FFG's card database has no tokens, so a new token's localized images are made by hand: run the token through the download stage, put each locale's image in that locale's download folder, and run the remaining stages with `--pin`, so later runs leave them alone. The steps are kept on the forceteki wiki (section 14).

## 10. Recovery

**S3 versioning is an open decision (section 17).** If it is turned on for `karabast-data`, with a lifecycle rule that deletes old versions after about 90 days, every overwritten file stays recoverable for that long, and `restore` works there. Without it, wrong images are fixed by re-running the tool for those cards from swudb and FFG.

| What goes wrong | What happens | How to recover |
|---|---|---|
| A run stops partway | Unfinished cards still look unprocessed, and the index isn't saved | The next run redoes them |
| The index is wrong or mangled | The server rejects it, keeps its last good copy, and posts a Discord alert | The next run rebuilds it, or start one by hand; with versioning, restoring the previous version also works |
| Wrong images are uploaded (a bad correction or an operator mistake) | Visible on the site | With versioning, `restore` the card or set to its versions from before the mistake. Without it, re-run the tool for those cards; a hand correction whose original isn't on swudb has to be redone by hand |
| Two runs mix one card's files | `verify` lists the card | Re-run that card |
| A file is uploaded by hand without labels | A main file is treated as unprocessed; a locale file is left alone | Re-run the card with the tool, using `--pin` if it's a correction |

## 11. Validating the port

Testing moves through three places, in order: a local S3 in Docker, a second S3 bucket in our AWS account, then production. The tool's bucket and S3 endpoint options let the same code target any of them. The port replaces the Python script only after every check below passes.

**Stage 1: local S3 in Docker.** All development and automated tests run against a local S3 container. The client repo already runs Adobe's S3Mock this way on port 9090 for cosmetics work, and `scripts/syncS3.ts` already talks to it; forceteki's `docker-compose.yml` gets the same service. If the mock lacks an S3 feature the tool relies on, such as versioning for `restore` or conditional writes for the optional lock, that part is tested in stage 2 instead.

1. **Behavior inventory.** Every Python behavior in section 5 becomes a named unit or integration test: per-set special cases, file naming, FFG filtering, face naming and turning, fallback rules, the upload check, retries, token mode and the strict-locales exit codes.
2. **Side-by-side comparison.** Run both pipelines for TWI, IBH, TS26, HMW and the current preview set, in every locale: once on the same downloaded inputs, to compare the processing, and once from each tool's own downloads, to compare which images they fetch and how they name and turn them. The script needs forceteki-client #939 for FFG's new API. Require:
   - the same output paths,
   - the same image dimensions,
   - visual similarity above an agreed threshold (for example SSIM of at least 0.99), plus side-by-side sheets for a human pass.
3. **Discovery parity.** For the same sets, the swudb API and image probing must find the same cards and faces.
4. **Index parity.** After a scripted sequence of runs (new cards, updated images, pins, a run stopped partway, two overlapping runs), the index each run maintains must equal a full rebuild from the images.

**Stage 2: a second bucket in our AWS account,** for example `karabast-data-staging`. It is set up like production: public-read, with versioning on. The Python script keeps owning production throughout.

1. **Full upload.** Upload every set into the second bucket with the new tool, as the cutover will.
2. **Bucket against bucket.** Compare the second bucket with production file by file:
   - every production key exists in the second bucket,
   - it has the same dimensions and passes the similarity check,
   - every file carries its labels.

   Side-by-side sheets go to a human pass.
3. **The workflow on its real schedule.** Point the workflow at the second bucket for a few days. Update runs, the full run, pins, `verify` and `restore` all run for real.
4. **The site against the second bucket.** A dev server and a dev build of the client read the indexes and images from the second bucket. This needs the client's image base URL to become configurable; today it is hardcoded in `s3Utils.ts`.

**Stage 3: production.**

1. **Dry run against production.** Run `--to check-exists` against the live bucket for every set. The plan should contain only re-encoded images: no new or missing keys and no header changes. That shows the key layout and header logic match.
2. **Cutover.**
   - If versioning is adopted, turn it on first. Then re-upload every set with the new tool. Every file is re-encoded anyway, and this gives every file its labels.
   - Build the indexes for the current preview sets.
   - Point the workflows at production, in dry-run mode for a few days, then let them write.
   - The re-encoded images look the same, so no cache bust is needed.

After cutover we suggest keeping the second bucket for testing future pipeline changes. It holds copies of public images, a couple of gigabytes, so it costs little.

On the server side, the index fetching, the checks and the endpoint are tested with the existing harness: virtual clock, `FakeHttpClient` in place of S3, and the fake DB.

## 12. Server and client changes

**The server reads indexes on demand.** It keeps its copy of each index in memory. When the page asks for card status and that copy is more than an hour old, it re-fetches each preview set's index from its public URL with `If-None-Match`. The page is therefore at most an hour behind the latest run.

- An unchanged index costs a 304 of a few hundred bytes.
- When nobody opens the page, there is no traffic at all.
- No polling, and no AWS credentials on the server.
- The index location is configurable, so a dev server can read the second test bucket (section 11).

**Before using an index, the server checks it:**

- the format matches,
- the set code matches,
- card numbers are unique and in range,
- it still lists every card the last good copy listed, since the pipeline never deletes images, unless the run that built it was explicitly told to allow removals.

A valid index replaces the server's copy. An invalid one is ignored: the server keeps its last good copy and posts one Discord alert per bad version to the existing error channel.

Fargate keeps nothing across restarts. If the index is bad when the server starts, the page shows only the cards the server has data for until it's fixed. If we want the last good copy to survive restarts, the server could keep it in DynamoDB, as the only writer, storing only checked data. We suggest starting without that.

**The new public endpoint** (name to be agreed) sends only what the page uses. Every set is a group. A preview set lists all its revealed cards; a released set lists only its unimplemented cards.

```
GET /api/card-status
{
  "sets": [
    { "set": "IC27", "preview": true, "cardCount": 194, "cards": [
        { "number": 22, "name": "Moff Gideon, Cold Calling" },
        { "number": 38, "name": "Admiral Holdo, We Are The Spark", "implemented": true },
        { "number": 25, "name": "…", "implemented": true, "landscape": true }
    ] },
    { "set": "SOR", "cardCount": 252, "cards": [ { "number": 12, "name": "…" } ] }
  ]
}
```

The values above are illustrative.

| Field | What the page uses it for |
|---|---|
| `set` (per set) | Image URLs and the set filter |
| `preview` (per set) | Which sets show a full grid; sent only when true |
| `cardCount` (per set) | The "of 194" in the progress line, from the set's card count in `SwuSetData` |
| `number` | Image URLs and sorting; set plus number also identifies each card in the rendered list |
| `name` | Name search: the server's title and subtitle, or swudb's title for cards the server has no data for |
| `implemented` | The status marker and the implemented / not-implemented filter; sent only when true |
| `landscape` | Shows bases as landscape tiles, in the grid and the hover preview; sent only when true |

- **Size.** About 55–60 bytes per card, or roughly 12 KB for a 200-card set. The game server doesn't compress HTTP responses, so that is what goes over the wire. A repeat visit with unchanged data gets a 304, because Express adds an ETag by default.
- **Counts** such as "150 implemented" are computed by the client from the list.
- **The join.** Index entry, then `_setCodeMap.json` (`SET_NNN` to card id), then the card data in `DeckValidator`. This already handles reprints and duplicate numbers within a set. A mock card without an image yet is still listed.
- **Image-only cards never enter card data,** so deck validation and the engine are unaffected.
- **Why not have the client read the indexes itself?** The join needs the server's card data anyway, and one endpoint keeps the client simple.
- **The old endpoint.** `GET /api/get-unimplemented` stays until the client has switched. Each new route gets a `RouteAuthManifest` row.

**Client:**

- The Unimplemented page keeps its name and route. It shows each preview set as a full grid of revealed cards with an implemented / not-implemented marker, and progress such as "194 of 194 revealed, 150 implemented".
- A filter shows all cards, only implemented cards, or only unimplemented cards.
- Name search covers every card. Cards known only from swudb are searchable by title.
- Unimplemented cards from released sets keep their own section.
- The card image base URL, hardcoded in `s3Utils.ts` today, becomes configurable, so a dev build can show the second test bucket.
- `images-scripts/` is deleted once the port is signed off.

## 13. Alternative considered: the game node

The job could run on the game node instead, as a separate low-priority child process. We chose not to, because Cloudflare already throttles some of the game node's swudb deck-list requests, and scanning from the same IP would make that worse. It would also need:

- a native image library among the server's runtime dependencies,
- write access to the image bucket for the game node,
- CPU and memory safeguards on a 2 vCPU / 4 GiB task.

Its advantages would be a "run now" button on our own site and no wait for the server to notice a change. Neither matters much with update runs every six hours and GitHub's run button.

## 14. Infra and repo setup

- **forceteki-infra:**
  - the two workflows, with the steps they share (the keepalive and the Discord alerts) in one composite action,
  - in CDK, the GitHub OIDC provider (if the account doesn't have one yet) and the role from section 7,
  - in the repo settings (admins), the two environments (only `main` may deploy to them, admin bypass off) and the Discord webhook secret.
- **The `karabast-data` bucket,** if versioning is adopted (section 17): turn it on, and add a lifecycle rule that deletes old versions after about 90 days.
- **A second bucket** for stage 2 testing (section 11), set up like production: public-read, with versioning on. During the trial the workflow's role has permissions on this bucket only; production permissions are added at cutover.
- **forceteki:** add the S3 mock service to `docker-compose.yml`. The server needs no new permissions.
- **Both repos:** confirm that `main` requires a reviewed PR. The workflow files live in forceteki-infra, and the code they run comes from forceteki.
- **Wiki pages,** written before cutover, when the Python script's README stops applying:
  - on forceteki's wiki, "Card images": what the tool does, labels, pins and corrections made by hand, localized token images made by hand (section 9), and adding a set (its card count in `SwuSetData`, with the set added last in `SwuSetId`, whose order decides a card's newest printing);
  - on forceteki-infra's wiki, "Card image workflows": running each workflow by hand, what each Discord alert means and what to do about it, and switching the FFG workflow off and on.

  The option list stays in the tool's `--help`, so the wiki doesn't drift from the code.

## 15. Rollout

1. **Spike in forceteki-infra.** A throwaway workflow on a GitHub runner that:
   - calls `getAllSets` and `getSetInfo`,
   - requests a few images,
   - reports status codes and Cloudflare headers,
   - prints the OIDC subject GitHub issues,
   - saves and restores a value in the Actions cache,
   - re-enables itself through GitHub's API.

   It confirms that the runners aren't challenged and pins down the trust-policy strings. It also checks the two things the update runs' check and the keepalive depend on.
2. **Port, tested against local S3** (section 5, and section 11 stage 1).
3. **Second bucket** (section 11, stage 2). Create the bucket, set up the AWS role, environments and workflow against it, then run the comparison and a few days on the real schedule. The endpoint and new page can be built against it at the same time.
4. **Production cutover** (section 11, stage 3). Turn on versioning if it was adopted, re-upload with labels, build the indexes, and point the workflow at production, dry-run first. The Python script is retired after sign-off.
5. **Switch the client** to the new page, then remove `get-unimplemented`.

## 16. Risks

| Risk | Mitigation |
|---|---|
| Cloudflare challenges or throttles GitHub's runners | The spike (2026-12-07) saw no challenge or throttling from three runners, a burst included; that is one sample, so the rest stays. Update runs start with one small API call and stop there unless something changed; the only full re-check is the daily full run. If blocked, run the tool by hand as today; the indexes and the new page still work |
| swudb changes or removes its API | Strict response validation, with a clear error naming the failed call or changed field in the run summary and on Discord; fall back to image probing until the tool is fixed; we can raise it with swudb's maintainers |
| FFG changes or replaces its API again, as it did twice in December 2026 | Strict validation; only the FFG workflow fails, English images are unaffected, and the other locales keep English copies; disable the FFG workflow until its client is fixed. `fetch-cards` reads the same API with the same response types, so one fix covers both |
| A new token has no localized images | They are made by hand (section 9); until then the other locales show the English image |
| swudb changes its image URLs | The run fails visibly; the tool is fixed and re-run |
| Someone runs the workflow without permission | Section 8: only people with write access to forceteki-infra can run it, `main`-only environments, AWS trust pinned to them; second-admin sign-off can be turned on if needed |
| GitHub delays or drops a scheduled run | The next run catches up; runs are idempotent |
| GitHub switches the schedule off after 60 days without activity in forceteki-infra | Each workflow keeps itself enabled through GitHub's API; the spike showed the call works with `GITHUB_TOKEN`, though not yet that it resets the timer. If it doesn't, re-enable by hand or add a scheduled commit |
| An update run's check misses a change: a swapped image or lost saved counts | The daily full run doesn't depend on the check; new translations come from the daily FFG run |
| A scheduled run overwrites a hand correction | Pinned cards are skipped |
| An index is wrong or corrupted | The server rejects it and keeps its last good copy; the next run rebuilds it; with versioning, restoring it also works |
| Two runs mix one card's files | `verify` finds it and a re-run fixes it; an optional lock can prevent it |
| The port changes image output | A local side-by-side comparison, a full trial in a second bucket, and a dry run against production before cutover |

## 17. Open decision: S3 versioning for `karabast-data`

Whether to turn on S3 versioning for the production image bucket is still undecided. Everything else in this design works either way. The staging bucket has versioning regardless, so `restore` gets built and tested.

**What it buys: an exact, fast undo of any overwrite.**

- Wrong images from a bad hand correction, an operator mistake or a pipeline bug can be put back with `restore`, for one card or a whole set.
- The cutover re-uploads every card image once. If the new tool's output turns out wrong, `restore --before <cutover time>` puts every set back exactly as it was.
- A bad index can be restored, though a rebuild from the images works without versioning too.

**What happens without it.**

- The index doesn't need it: a run can always rebuild it from the images.
- Most card images can be recreated by re-running the tool from swudb and FFG. That is slower, and not byte-identical.
- A broken cutover can be undone with the Python script's local cache, but only until the script is retired (FE3 in the plan).
- Lost for good: a hand-corrected image whose original isn't on swudb, a localized token image made by hand and not kept elsewhere, and any image swudb or FFG has since changed or removed.

**Cost.** Turning versioning on is free; the old copies it keeps are what cost money.

- The card images are about 1 GB (about 300 KB per card across five languages).
- The cutover's re-upload keeps one old copy of all of them for 90 days: about $0.02 a month, about $0.07 in total.
- Ordinary use adds a few megabytes. Expiring old versions is free, and rollbacks cost only request charges.

**If adopted:**

- Turn it on before the cutover's re-upload.
- Apply the 90-day expiry rule to the whole bucket, not just `cards/`. Versioning covers every prefix, and anything else in the bucket that gets overwritten (`ui/`, `game/`) would otherwise keep its old copies forever.
- Once turned on, versioning can be suspended but never fully removed.
