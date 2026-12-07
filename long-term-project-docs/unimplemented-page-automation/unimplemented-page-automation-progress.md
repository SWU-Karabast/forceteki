# Unimplemented page automation: progress

This file tracks the status of the work in [unimplemented-page-automation-plan.md](unimplemented-page-automation-plan.md). The plan defines the PRs, admin tasks and gates listed here, and the design is in [unimplemented-page-automation-proposal.md](unimplemented-page-automation-proposal.md). This file holds only status.

**Keeping it current:**

- Update a PR's row in the same PR that changes its state, and again when it merges.
- Add each merged PR to [Merged PRs](#merged-prs).
- Record a decision in [Decisions](#decisions) when it settles, and update the design or plan in the same PR.
- Each row has one owner. If two rows conflict in a merge, keep both changes.

**Last updated:** 2026-12-07. The I0 spike has run, and its results are in the plan: swudb, FFG, OIDC and the Actions cache all work from GitHub's runners. SKY is now in preview.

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
| BE1 | forceteki | Shared definitions | — | **in review** | AMMayberry1 | #3239 | 2026-12-06 |
| BE2 | forceteki | Tool skeleton, storage, local S3 | BE1 merging | ⬜ | — | — | 2026-12-06 |
| BE3 | forceteki | swudb and FFG clients | BE1 merging | ⬜ | — | — | 2026-12-06 |
| BE4 | forceteki | Image processing | BE1 merging | ⬜ | — | — | 2026-12-06 |
| BE5 | forceteki | Stage pipeline at parity with Python | BE2, BE3, BE4 | ⬜ | — | — | 2026-12-06 |
| BE6 | forceteki | Labels, index upkeep, maintenance commands | BE2 | ⬜ | — | — | 2026-12-06 |
| BE7 | forceteki | Update runs and full runs | BE3, BE5, BE6 | ⬜ | — | — | 2026-12-06 |
| BE8 | forceteki | Comparison tools | BE2, BE4 | ⬜ | — | — | 2026-12-06 |
| BE9 | forceteki | Server `card-status` endpoint | BE1 merging | ⬜ | — | — | 2026-12-06 |
| BE10 | forceteki | Remove `get-unimplemented` | Gate 3 | ⬜ | — | — | 2026-12-06 |
| FE1 | forceteki-client | Configurable card image base URL | — | ⬜ | — | — | 2026-12-06 |
| FE2 | forceteki-client | New page | — (builds against a mocked response) | ⬜ | — | — | 2026-12-06 |
| FE3 | forceteki-client | Delete `images-scripts/`, update docs | Gate 3 | ⬜ | — | — | 2026-12-06 |
| I0 | forceteki-infra | Spike workflow | — | **in review** | moyerr | (this PR) | 2026-12-07 |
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
| How does the Python pipeline treat PNG transparency? | Plan BE4 | Open: settle it in BE4, confirm with BE8. |
| Which S3 features does S3Mock lack? | Plan section 5 | Open: anything it lacks moves to the trial. |

## External coordination

| Item | Affects | State (2026-12-06) |
|---|---|---|
| `santiagovazquez/include-last-update-to-unimplemented-cards` adds a last-updated time to `get-unimplemented` | BE10, which removes that endpoint | Not yet discussed with its author |
| SKY is in preview (`releaseStage: Next`, added in #3238) | SKY's `cardCount` on swudb is 267, above the default scan limit of 265, so SKY needs a `CardImageSetConfig` entry or `checkCardStatusIndex` will reject its index once cards 266–267 are revealed | Found by the I0 spike on 2026-12-07; not yet fixed |

## Merged PRs

Newest first.

| Date | PR | IDs | What it delivered |
|---|---|---|---|
| — | — | — | None yet |
