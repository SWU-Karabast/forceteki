# Unimplemented page automation: progress

This file tracks the status of the work in [unimplemented-page-automation-plan.md](unimplemented-page-automation-plan.md). The plan defines the PRs, admin tasks and gates listed here, and the design is in [unimplemented-page-automation-proposal.md](unimplemented-page-automation-proposal.md). This file holds only status.

**Keeping it current:**

- Update a PR's row in the same PR that changes its state, and again when it merges.
- Add each merged PR to [Merged PRs](#merged-prs).
- Record a decision in [Decisions](#decisions) when it settles, and update the design or plan in the same PR.
- Each row has one owner. If two rows conflict in a merge, keep both changes.

**Last updated:** 2026-12-09. BE1 merged with these docs in #3239. I0 is finished: its results merged into the plan in #3248, and swudb, FFG, OIDC and the Actions cache all work from GitHub's runners. SKY is now in preview. BE2, BE3 and BE4 merged together in #3246, which also gives each set its own card count. BE5 is in review in #3265, and now also carries the labels, pins and locale-file rules. The decisions it made that change the workflow (I2) merged ahead of it in #3264.

## Gates

The test stages from the plan's [trial and cutover section](unimplemented-page-automation-plan.md#4-trial-and-cutover).

| Gate | What it means | State |
|---|---|---|
| Gate 1: local S3 | The stage 1 checks pass against S3Mock: the behavior inventory specs, the comparison with the Python output, discovery parity and index parity. | ⬜ |
| Gate 2: staging trial | Every set uploaded to the staging bucket; a clean bucket-against-bucket comparison; a few days of the workflow on its real schedule without failures; the site reviewed against staging. | ⬜ |
| Gate 3: cutover | The cutover runbook has been completed, the workflow writes to production, the new page is live for everyone, and the Python script is retired. | ⬜ |

## Pull requests

**States:** ⬜ not started · **in progress** · **in review** · ✅ merged.

"Waiting on" starts as each PR's "Starts after" from the plan's [PR table](unimplemented-page-automation-plan.md#all-prs). Once work starts, replace it with whatever is actually blocking.

| ID | Repo | What | Waiting on | State | Owner | PR | Updated |
|---|---|---|---|---|---|---|---|
| BE1 | forceteki | Shared definitions | — | ✅ | AMMayberry1 | #3239 | 2026-12-06 |
| BE2 | forceteki | Tool skeleton, storage, local S3 | — | ✅ (one PR with BE3 and BE4) | AMMayberry1 | #3246 | 2026-12-08 |
| BE3 | forceteki | swudb and FFG clients | — | ✅ (one PR with BE2 and BE4) | AMMayberry1 | #3246 | 2026-12-08 |
| BE4 | forceteki | Image processing | — | ✅ (one PR with BE2 and BE3) | AMMayberry1 | #3246 | 2026-12-08 |
| BE5 | forceteki | Stage pipeline at parity with Python, with labels and pins | — | **in review** | AMMayberry1 | #3265 | 2026-12-09 |
| BE6 | forceteki | Index upkeep, maintenance commands | BE2 | ⬜ | — | — | 2026-12-09 |
| BE7 | forceteki | Update runs and full runs | BE3, BE5, BE6 | ⬜ | — | — | 2026-12-06 |
| BE8 | forceteki | Comparison tools | BE2, BE4 | ⬜ | — | — | 2026-12-06 |
| BE9 | forceteki | Server `card-status` endpoint | — | ⬜ | — | — | 2026-12-07 |
| BE10 | forceteki | Remove `get-unimplemented` | Gate 3 | ⬜ | — | — | 2026-12-06 |
| FE1 | forceteki-client | Configurable card image base URL | — | ⬜ | — | — | 2026-12-06 |
| FE2 | forceteki-client | New page | — (builds against a mocked response) | ⬜ | — | — | 2026-12-06 |
| FE3 | forceteki-client | Delete `images-scripts/`, update docs | Gate 3 | ⬜ | — | — | 2026-12-06 |
| I0 | forceteki-infra | Spike workflow | — | ✅ | moyerr | #3248 | 2026-12-08 |
| I1 | forceteki-infra | CDK: GitHub OIDC provider, workflow role, staging bucket | — | ⬜ | moyerr | — | 2026-12-07 |
| I2 | forceteki-infra | The workflow | BE7 (drafting can start after BE2) | ⬜ | — | — | 2026-12-06 |
| I3 | forceteki-infra | Point the workflow at production | Gate 3 | ⬜ | — | — | 2026-12-06 |

## Admin tasks

| ID | What | Waiting on | State | Updated |
|---|---|---|---|---|
| A1 | GitHub settings for forceteki-infra: write access limited to the people who may start runs, the two environments, the Discord webhook secret, and confirming `main` requires reviewed PRs in both repos | Needed before I2 runs | ⬜ | 2026-12-06 |
| A2 | Deploy I1 with `cdk deploy` | I1 | ⬜ | 2026-12-06 |
| A3 | Production bucket versioning and the expiry rule | The versioning decision below; done at cutover only if adopted | ⬜ | 2026-12-06 |

## Decisions

| Question | Where it's argued | State |
|---|---|---|
| Turn on S3 versioning for `karabast-data`? | Design §17 | Open |
| Who can start a run by hand? | Design §8 | Settled 2026-12-05: anyone with write access to forceteki-infra; there is no allowlist inside the workflow. |
| Require a second admin's sign-off on manual runs? | Design §8 | Settled 2026-12-05: not for now. It can be turned on later in the manual environment's settings. |
| Use swudb's undocumented API? | Design §3 | Settled 2026-12-05: yes, with clear errors when it changes and a fallback to probing image URLs. |
| Rename the page? | Design §12 | Settled 2026-12-05: no, it stays "Unimplemented". |
| The SSIM threshold for the comparison with the Python output | Plan BE8 | Open: calibrate it in BE8. |
| Gate the new page with a feature flag during the trial and cutover? | Plan FE2, BE9 | Open. Recommended: yes. |
| Does the workflow run forceteki's `main` or a reviewed tag? | Design §8 | Open |
| How does the Python pipeline treat PNG transparency? | Plan BE4 | Settled 2026-12-07: it drops transparency without blending, so a transparent pixel keeps the colour stored under it (checked against the Python loader in Docker for RGBA, palette and greyscale PNGs). The port does the same; BE8 confirms it on real images. |
| Where does each set's card count come from? | Design §4, plan BE1 and BE3 | Settled 2026-12-08: it is entered by hand in `SwuSetData`, where it is required, when the set is added. It replaces the Python script's shared limit of 265, which misses SKY's cards 266 and 267. swudb's `cardCount` is checked against it, but isn't enough alone, since HMW's is null. FFG's arrives only after previews. |
| What happens when our card count and swudb's disagree? | Design §4, plan BE3 and BE7 | Settled 2026-12-08: the job fails, since a person has to work out which is wrong, and the failure is posted to Discord. That includes swudb revealing a card above our count. The run's other sets still finish. There is no override for a wrong swudb count until one is needed, since adding it takes a PR either way. |
| Fix the Python script's limit for SKY? | — | Settled 2026-12-08: no, the TypeScript tool replaces it. Until then, a hand run of the script can pass `--max-attempts 267` for SKY. |
| How does `run` find a set's cards? | Plan BE5 | Settled 2026-12-09: from swudb's `getSetInfo`, after both set-size checks. If the API fails, it probes image URLs up to the set's card count; `--discovery probe` probes from the start. |
| Does a job fail when some of its cards fail? | Design §7, plan BE5, BE7 and I2 | Settled 2026-12-09: no. The job stays green and posts the cards' problems to Discord, and the next run retries them. A disagreement between our data and swudb's fails the job, and that is posted to Discord too. GitHub emails a failed scheduled run only to whoever created the workflow or last changed its schedule, so Discord is the team's alert. |
| Which PR has the locale-file rules? | Plan BE5 and BE6 | Settled 2026-12-09: BE5, since the first upload already needs them. BE6 keeps the index and the maintenance commands, and keeps the index current in `run`. |
| How do hand corrections survive the tool's runs? | Design §9 and §11, plan BE5 and section 4 | Settled 2026-12-09: runs skip pinned cards. `--cards` names cards to process, and naming a pinned card updates it and keeps its pin; `--pin` (with `--cards`) pins them in the same upload. Corrections already in production are found by the trial's bucket comparison and pinned before the cutover re-upload; many tokens were edited by hand. |
| Protect hand-edited tokens? | Design §6 and §9, plan BE5 | Settled 2026-12-09: tokens are pinned like cards, with the pin label on the token's English standard file. A token run always names its tokens, so only `--pin` replaces a pinned token, and it stays pinned. |
| Which S3 features does S3Mock lack? | Plan section 5 | Settled 2026-12-07: S3Mock 5.2.3 passes the store contract except a copy of an earlier version onto its own key, which it ignores. `restore` is checked against the in-memory store and in the trial. |

## External coordination

| Item | Affects | State (2026-12-08) |
|---|---|---|
| `santiagovazquez/include-last-update-to-unimplemented-cards` adds a last-updated time to `get-unimplemented` | BE10, which removes that endpoint | Not yet discussed with its author |
| SKY is in preview (`releaseStage: Next`, added in #3238) | BE7 and the trial, which can use SKY instead of testing with `--set` alone. SKY's `cardCount` on swudb is 267, above the old shared scan limit of 265, so `checkCardStatusIndex` would have rejected its index once cards 266–267 were revealed. | Found by the I0 spike on 2026-12-07. Fixed in #3246, which gives each set its own card count in `SwuSetData`; SKY's is 267, matching swudb. |

## Merged PRs

Newest first.

| Date | PR | IDs | What it delivered |
|---|---|---|---|
| 2026-12-09 | #3264 | — (docs) | The plan and design for I2's alerts: a card that fails keeps the job green and is posted to Discord, and a failed job is posted to Discord too, since GitHub emails it only to whoever created the workflow or last changed its schedule |
| 2026-12-08 | #3246 | BE2, BE3, BE4 | The card-images tool's skeleton (command line, options, run config, logging, exit codes), the S3 store with its in-memory fake and the S3Mock contract tests, the swudb and FFG clients with probing and the set-size checks, image processing matched to the Python pipeline, and a card count for each set in `SwuSetData` |
| 2026-12-08 | #3248 | I0 | The spike's results in the plan and design: swudb and FFG answer GitHub's runners without challenge or throttling, the OIDC subject format for I1, the Actions cache pattern for I2's counts file, and the keepalive call |
| 2026-12-06 | #3239 | BE1 | The design, plan and progress docs, and the shared card-image definitions: S3 keys, labels, the card-status index and its checks, the per-set config, `isInPreview` |
