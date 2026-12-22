# LKI Redesign — Decisions and Insights

**Status:** living document. Updated as the design progresses. Last reviewed for handoff on
2026-11-01 against `main` at `445792e61`. Updated on 2026-11-05 by the new feature owner: D-36 decided, and
D-37 to D-39 decided from the behavior-delta audit (register §G.2). Re-checked on 2026-11-13 after
merging `main` into the branch (register §I). Step 3.1 built on 2026-11-16, on the same branch.

Companion to [lki-redesign-special-cases.md](./lki-redesign-special-cases.md), which analyses specific
code sites needing special handling, and [lki-migration-register.md](./lki-migration-register.md), the
per-site work list. This file tracks **what we have decided** and **what we have learned about how the
engine actually behaves today**.

---

## Start here

> **The sweep is under way (step 3.2).** D-36 to D-39 merged in
> [#3187](https://github.com/SWU-Karabast/forceteki/pull/3187), and the codemod in
> [#3234](https://github.com/SWU-Karabast/forceteki/pull/3234). On 2026-11-18 D-37 was revised: a
> card has two views, and each answers about one moment. The last-known view (`getLastKnownProperties`)
> holds characteristics only; the current view (`getCurrentProperties`) holds the card as it is now,
> presence included. Before, one view mixed members that answered about different moments, and nothing
> at the call site said which. The full suite passes, and the behavior-delta audit (register §G.2)
> checks the built getter against D-37 to D-39 at every site the suite reaches: none of the 237
> disagrees. An independent review (2026-11-17) found a bug and gaps in the tests and documents, now
> fixed on the branch, and three cases where the default reads a card wrongly in the zone it went to
> (F1 to F3), which are open with pending specs (register §B.3).
>
> D-38 is decided (2026-12-10): the engine hands a selector callback its candidate's current view, named
> `…Current` ([step 3.1](#31--widen-the-properties-surface), "The decision"). The sweep of SOR and SHD
> ([#3247](https://github.com/SWU-Karabast/forceteki/pull/3247)) carries the groundwork; one PR then
> switches every set at once, and the sweeps resume after it. The review's option (c), a rule by when a
> reference was bound, changed 26 answers in the suite and improved none; F1 and F3 get narrower fixes.

**Reading order.** This section, then §1 and §1.1 (the design), then §7 (the plan and where it stands),
then the register (the work list). Everything else is reference: §2–§6 hold the reasoning behind each
decision, and the special-cases document opens with an index of its analyses. Much of that reasoning
was written before the code existed, so where a decision was later dropped or changed it carries a
*Status* note. Trust those notes, and [Decided but not built](#decided-but-not-built), over the prose.

### What has merged

| Change | What it delivered |
|---|---|
| [#2931](https://github.com/SWU-Karabast/forceteki/pull/2931), commit [`49405da2d`](https://github.com/SWU-Karabast/forceteki/commit/49405da2d2bbcef67a4180e4f8ed081cbd33e4cd), 2026-10-12, "LKI Refactor - Part 1" | Phases 0 and 1: the baselines, the `server/game/core/lki/` module (registry, `CardRef`, live and recorded properties, the getter), the record lifecycle, `Card.identityId`, the third setup parameter, seven migrated cards, and these three documents. |
| [#3030](https://github.com/SWU-Karabast/forceteki/pull/3030), commit [`19421b9f3`](https://github.com/SWU-Karabast/forceteki/commit/19421b9f3fb6f8dc6250ea814d63fb57c5367b84), 2026-10-26, "LKI refactor pt 2" | Step 3.0, the opt-in flag (`Card.usesLkiRegistry`, `ICardStateInternal.forCard`, `LiveOnlyCardStateGetter`) with its five specs; a Commandeer spec and a pending Maul spec; and a correction pass over all three documents (D-34, D-35, SC-21, register §I). It also reordered the plan to 0 → 1 → 3 → 2 → 4. |
| [#3187](https://github.com/SWU-Karabast/forceteki/pull/3187), commit `b78ac4694`, 2026-12-01, "LKI refactor pt 3 - new data structures" | Step 3.1: the two views (D-37) over the full properties surface (D-36), one class per view and backing, the records built through the last-known view, no tombstones (D-39), the first record winning within an action, the `forceteki/no-lki-engine-access` lint rule, the behavior-delta audit (`npm run lki-audit`), and decisions D-36 to D-39. |
| [#3234](https://github.com/SWU-Karabast/forceteki/pull/3234), commit `3efbc6229`, 2026-12-07, "Add the LKI codemod, its selector lint rule and the migration guide" | Steps 3.2–3.4's tooling, changing no card: the codemod, the selector lint rule (on for no set), the audit's adaptation, the authoring guidance and the [migration guide](./lki-migration-guide.md). |

Nothing else for this work has landed. The sweep of SOR and SHD is in progress on
`ammayberry1/lki-sweep-sor-shd` ([#3247](https://github.com/SWU-Karabast/forceteki/pull/3247)), which also
removes the selector lint rule, since a selector reads its candidate directly (D-38, revised 2026-12-10),
and lays the groundwork for handing a selector its candidate's current view (D-38, decided 2026-12-10).
One PR then makes that switch across every set, and the other sets follow, two at a time (step 3.2).
Phase 2 and phase 4 are planned, not built. D-40 (2026-12-12) sets the end state: card code never holds a
`Card`. The plan is §7's ["Card code holds no `Card`"](#card-code-holds-no-card-d-40); its first step can
start beside the sweeps.

### Where the plan stands

| Phase | State |
|---|---|
| 0 — baselines and gates | ✅ done ([#2931](https://github.com/SWU-Karabast/forceteki/pull/2931)) |
| 1 — core components, seven migrated cards | ✅ done ([#2931](https://github.com/SWU-Karabast/forceteki/pull/2931)) |
| 3.0 — the opt-in flag | ✅ done ([#3030](https://github.com/SWU-Karabast/forceteki/pull/3030)) |
| 3.1 — widen the properties surface, and build D-37 to D-39 | ✅ done ([#3187](https://github.com/SWU-Karabast/forceteki/pull/3187)). The two views cover every member card code reads, apart from engine machinery. Reviewed on 2026-11-17 (three findings open, register §B.3), revised on 2026-11-18 (two views, one moment each), and reviewed twice more on 2026-11-19 |
| 3.2–3.4 — the codemod, its verification, authoring guidance | In progress. The tooling landed in [#3234](https://github.com/SWU-Karabast/forceteki/pull/3234); the sweep goes two card sets per PR (decided 2026-12-03), SOR and SHD first ([#3247](https://github.com/SWU-Karabast/forceteki/pull/3247)). D-38 decided on 2026-12-03, revised on 2026-12-10 and settled the same day: the engine hands a selector its candidate's current view, named `…Current`. #3247 carries the groundwork, and one PR switches every set before the sweeps resume |
| 2 — event plumbing | Not started; runs after phase 3 |
| 4 — grow the opted-in set | Not started |
| D-40 — card code holds no `Card` | Decided 2026-12-12; plan proposed in [§7](#card-code-holds-no-card-d-40), not started |

### Open decisions

| Decision | Tracked in | State |
|---|---|---|
| Reading a card in the zone it went to, in the action it left play (F1 and F3 from the review) | register §B.3, [step 3.1](#31--widen-the-properties-surface) | **Open.** Each has a pending spec and a proposed fix. F2 is settled for now with D-38: card code's own zone filters read their cards directly, as a selector reads its candidate (2026-12-10). D-40 makes that interim: the present switch hands them over as current views |
| The candidate reads the selector lint rule would still flag after the codemod: kind checks kept on the live card to narrow it for a card-valued member or for passing it on, three reads the codemod cannot rewrite, and reads in the files it skips (delayed effects and the opted-in cards) | [step 3.2](#32--the-codemod), `scripts/lki-codemod/README.md` | **Superseded** (2026-12-10): selectors read their candidate directly, so the rule is gone and nothing is left for it to flag. Decided 2026-12-03 as: the rule allows a kept kind check structurally, the codemod writes a temporary-migration note above each kept check, and every other read the rule flags is fixed by hand in its set's sweep PR. The codemod still notes each delayed-effect file as temporary, and each kind check it keeps on another card |
| Fix for Maul, Master of the Shadow Collective's wrong-copy bug (DJ - Blatant Thief shares the cause and is unverified) | register §B.1 | Deferred by decision on 2026-10-23: "We'll do the fix later." The bug predates the LKI work. A candidate fix is identified and not applied |
| An event-level identity check | D-34, SC-21 | Not built. Only if wanted, and in shadow mode first |
| Turning on the departure assertion (`LkiRegistry.hasRecordFor`). Its 27 failures are all test-harness moves, so the harness has to declare them | D-22, register §G.1 | Not scheduled. Independent of the phases |
| The codemod's note on a read in engine code in a card file: an override of a hook §7 keeps as engine code (`takeControl`, `canAttachTo`, …) or a class that extends an engine class (`AdvantageAbility`). The note of another read left on the live card says that D-40 moves it onto the view before its flip, which §7 does not do there | [step 3.2](#32--the-codemod), [§7, "Exceptions"](#exceptions), the migration guide's "Other reads left on the live card" | **Open**, before the sweep of TWI and JTL (found 2026-12-12). No file in SOR or SHD has such a read; `PhantomIiModifiedToDock.ts`, `CreditToken.ts` and `Advantage.ts` do. Recommendation: the codemod treats such code as engine code and writes no note in it, and the guide's reason "an override of an engine method" names only the overrides §7 calls card code (`deployActionAbilityProps`, `setupLeaderBackSideAbilities`) |
| D-40, open question 1. The base: a reference typed by kind, or a current view? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: a reference typed by kind (`IBaseReference`), since card code mostly names the base, its comparisons with event cards and attack targets stay as written, and the generic getter signature serves it from C6 |
| D-40, open question 2. A triggered ability about its own card: does `context.source` take the event's reference? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: yes, checked by the identity audit (C7), with F1 settled alongside it, since a reference makes F1 matter more |
| D-40, open question 3. Systems at the flip: follow the card, or fizzle on a former copy? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: follow the card, so that the flip changes only `===` (D-34), and leave each system's former-copy rule (SWU 8.5.4) for later, one system at a time and in shadow mode first (SC-21) |
| D-40, open question 4. When do phase 4's opt-ins resume? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: at scale after the flip (C8), and before it only for cards that read `event.cardRef`, as the seven did |
| D-40, open question 5. When is the codemod deleted, and when is "the migration complete"? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: at C13, right after the getter's `Card` overloads go (C12), since the migration the codemod serves is complete when no channel hands card code a card |
| D-40, open question 6. A second all-sets switch for the present channels, or fold it into D-38's? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: a second switch, since D-38's is measured and needs nothing new, while the present switch needs the inputs step (C3) first and its own measurement |
| D-40, open question 7. `this.game` in a card class: refuse it? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: refuse it, with the setup-time catalogs on `AbilityHelper`, so that authors get one rule with no exception |
| D-40, open question 8. A current view kept past a change of copy: guard it? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: a test-mode assertion first, measured over both suites, before deciding whether such a view answers as a former copy |
| D-40, open question 9. `context.target`, `targets` and `costs` stay `any`? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: yes, with their card member reads converted by hand in C6, and a typed union only if the typed guard's report shows misses |
| D-40, open question 10. The views' `zone`: remove it, or keep a narrow card-facing zone? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Decided tentatively** 2026-12-13: remove it, since `zoneName`, a `captor` reference and a few `Player` queries replace every read in the tree today. The maintainer doubts that no card will ever need a zone, so the choice stays open to revision at any point of the sweeps or of C5: if a read of a card's `zone` turns up that those cannot replace, stop and raise it with the maintainer, explaining the case, before going on (the migration guide's "Sweeping a set", step 2). The fallback is the other option, a narrow card-facing zone whose members give views or references, never a live card; only the maintainer switches to it |
| D-40, open question 11. Real identity counters for event cards, bases and tokens (D-8): in phase 4, or a behavior step of their own after the flip? | D-8, [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open** (deferred to phase 4 before D-40); recommendation: a behavior step of their own after the flip, with C7's audit run again |
| D-40, open question 12. The typed guard as a script | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: a ts-morph script with its temporary allowances as comments at the site, since typed ESLint is off for speed |
| D-40, open question 13. A context's card after its own ability moves it: follow the card, or require the read before the move? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: follow the card, derived from the arrivals recorded on the context's own events, so that the selection stays the field's one writer |
| D-40, open question 14. Do specs see what card code sees? | [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40) | **Open**; recommendation: no, since the test harness's 17 reads of `Player`'s card-facing members move to the zone objects and `baseZone.base`, as the engine's own uses do, and no spec changes |

### Working agreements

These are the conventions the work so far followed. Keep to them so that the evidence stays comparable.

- **Engine changes are behavior-preserving; card changes are where behavior moves** (§7). Two engine
  steps of D-40 are the exception: the flip and the watchers' keying by identity (C8, C9) change answers
  for every card at once, and each is audited log-first.
- **An exemption made during the migration says that it is temporary** (maintainer decision,
  2026-12-03). Wherever the migration leaves something on the old pattern on purpose, such as a lint
  rule's allowance, an `eslint-disable` comment or a read kept on the live card, a comment there says
  that it is temporary, what will change it, and points to the migration guide (step 3.4).
  *Added 2026-12-13 (the maintainer's request):* the comment also shows, on a line of its own, roughly
  what the code becomes once the migration is complete (`Final form, roughly: …`), or, where that hangs
  on a decision not made yet, says that it is not known yet and why (`Final form: not known yet: …`). The
  line need not be exact: ideally it shows the affected code itself, and where that is hard, a generic
  example will do.
- **Every new test is mutation-verified.** Break the production line the test covers, confirm the test
  fails for the expected reason, and restore the line. Several phase-1 tests passed under their first
  mutation, which showed they were not testing what they claimed.
- **"Verified" means a committed test backs the claim.** Where a spec would assert a bug, write an
  `xit` that asserts the correct behavior and record the finding. The Maul spec is the model.
- **No benchmarking or performance measurement anywhere in this project** (project decision,
  2026-10-23). Design rationale about cost stays qualitative. One exception so far: a rough profiling pass
  of the LKI changes, approved by a maintainer on 2026-11-19 (register §G.3). The rule still stands, and
  each further pass needs a maintainer's explicit approval, because passes take a long time to run.
  Optimizations such as memoizing derived values belong to a separate project, not this one.
- **`file:line` anchors drift.** They were checked by reading the line each one points at, against
  `445792e61`. The linked file and the quoted content are the authority, not the number.
- **Gates for an LKI PR:** `npx eslint --quiet`, `npm run validate-cards`, `npm run validate-specs`,
  `npm run capture-states -- --check`, and the full suite in normal and undo mode. CI runs
  `npm run test-parallel` and `npm run test-parallel-undo`. Locally, run `npm test` and `npm run test-undo` serially: parallel mode
  may name only the failing suite. In undo mode each test runs twice with a rollback between.
- **Fast loop:** `npm run test-fast build/test/scenarios/lki/LkiOptIn.spec.js`. The path must be the
  compiled `build/test/...spec.js` file (see `CLAUDE.md`).
- **Measure any change to what the getter answers.** Run `npm run lki-audit` before and after it, and
  record the result in register §I. `npm run lki-audit -- --self-check` first shows the audit still works
  (register §G.2).

### Environment gotchas

- **`build/` is never cleaned.** Compiled specs from another branch linger and fail spuriously. Delete
  `build/`, or the stale file, when a failing spec has no `.ts` source (register §H).
- **Card data is generated and gitignored.** A fresh checkout or worktree, or a change to
  `card-data-version.txt` or `scripts/mockdata.js`, needs `npm run get-cards`. Without it every spec fails
  with "Card data hash mismatch". `npm run check-card-data` says whether the card data is current, without
  a download. Run it after switching branches or pulling.
- **Fast builds never refresh `build/test/json`.** They copy the card data into `build/` only when that
  folder is missing, so after `npm run get-cards` the copy is stale, and the mock-card import spec fails
  with "Card data for … not found". Delete `build/test/json` and run `npx cpy ./test/json/ ./build/`, or
  run a full `npm run build-test`. `npm run lki-audit` checks for this, and for compiled files with no
  source.
- **Undo mode replays a spec body against the same objects.** `spyOn` cannot be installed twice on the
  same registry, so [LastKnownInformation.spec.ts](../test/scenarios/lki/LastKnownInformation.spec.ts)
  patches by hand and keys its probes by `WeakMap`.
- **The action-boundary flush fires when the acting player's action completes.** A spec has to make the
  *game* observe the difference inside that action, because anything asserted after the last click
  has already seen the flush (SC-16).

### Rules sources

SWU rules 8.5 (copy, including the "new copy" rule these documents cite as 8.5.4) and 8.11 (last known
information) are summarised in
[09-special-rules.md](../.claude/reference/swu-rules/09-special-rules.md). The official rulings the
specs rely on are in
[admiral-control-lki-effects.md](../.claude/reference/swu-rules/clarifications/admiral-control-lki-effects.md).

### Terminology

This document grew while the design was still moving, and D-32 renamed the stored state late. Older
sections use the left-hand terms. The right-hand terms are what the code calls them.

| In older sections | In the code |
|---|---|
| footprint; "captured" properties | **record** — `IRecordedCardState`, read through `LastKnownFromRecord` (D-32). `RecordedCardProperties` and its unit and upgrade subclasses until 2026-11-19 |
| mint, minted, minting | **write a record**: `LkiRegistry.recordPending` stages it at `preResolutionEffects`, `commitPending` keeps it just before the handler (D-30) |
| accessor, live accessor | a view **from the card** — `LastKnownFromCard` and `CurrentFromCard`, sharing their reads through `ViewFromCard`. `LiveCardProperties` and its subclasses until 2026-11-19. Through a reference to a copy that no longer exists, the current view is `CurrentOfFormerCopy` |
| `IUnitPropertiesCaptured`, `…Recorded`, `…Accessor` (D-26) | `ILastKnownUnitProperties` on the last-known view, implemented by `LastKnownFromRecord` and `LastKnownFromCard`; `ICurrentUnitProperties` on the current view, implemented by `CurrentFromCard`. The last-known family was `ICardProperties`, `IUnitProperties` and so on until 2026-11-19 |
| instance, instance number, copy id | **identity** — `Card.identityId`, backed by the existing `InPlayCard._mostRecentInPlayId` counter. `inPlayId` and `mostRecentInPlayId` are the older zone-gated accessors |
| handle, reference | **reference** — card code holds an `ICardReference`, which has no way back to the card; the engine's side of it is `CardRef`, interned per `(card, identityId)`. Obtained with `getIdentity(card)` |
| `cardStates.getCardProperties`, `getLiveCard` (D-19 sketches) | `getLastKnownProperties` (D-24); `deref` is the engine-only escape hatch |
| flush | `LkiRegistry.flushRecords()`; `clearForRollback()` on rollback |
| legacy LKI | `event.lastKnownInformation`, built by `buildLastKnownInformation`; removed in phase 4 |

D-37 gives these terms their meaning, built in step 3.1 and revised on 2026-11-18. A **characteristic**
is what SWU 8.11.1 lists. **Presence** means whether a card is in play, attached, a resource or in an
attack, and where it is. A card has two **views**, each answering about one moment. The **last-known
view**, from `getLastKnownProperties` (`ILastKnownCardProperties`), holds characteristics as of the
moment its reference represents, and has no presence members. The **current view**, from
`getCurrentProperties`, holds the card as it is now, presence included: `ICurrentCardProperties` when
asked about a `Card`, and through a reference `ICurrentRefProperties`, which answers presence, with a copy
that no longer exists nowhere, and needs `isSameCopy()` before anything else. Until 2026-12-12 it answered
only whether the copy was in play, attached or a resource. The in-play guard is `wasInPlay()` /
`asInPlay()` on the last-known view and `isInPlay()` / `asInPlay()` on the current view. It was
`isInPlay()` on the one view before step 3.1, `hasInPlayStats()` from 2026-11-16 to 2026-11-18, and the
last-known view's asserting form was `asWasInPlay()` until 2026-11-19. `arena` is the location that is a
characteristic.

---

## 1. Problem statement

Cards that leave the arena may still be referred to by lingering triggers. Per SWU 8.11, those
triggers refer to the card's *last known* state before it left, not its current state.

Today this is handled by an opt-in mechanism
([LastKnownInformation.ts](../server/game/core/event/LastKnownInformation.ts)): game systems
choose to attach an `ILastKnownInformation` struct to an event, and card implementations choose to
read it. Both halves are manual, so both can be forgotten.

Goals of the redesign:

- Correct LKI by **default**, not opt-in
- A single mechanism, rather than LKI structs plus a parallel state-watcher copy
- First-class **card identity** (SWU 8.5.4 — a card re-entering play becomes a new copy)
- Card implementations interact with an accessor layer, not raw card objects

### 1.1 The design in brief

Three object kinds, with a strict separation of who may hold which:

| | What it is | Who holds it | Lifetime |
|---|---|---|---|
| **`Card`** | the live, mutable game object | engine only | the game |
| **`ICardReference`** (the engine's side: `CardRef`) | an opaque token, `(card, identity)`, interned by the registry | events, contexts, engine; card code as `ICardReference`, which cannot reach the card | transient — never in tracked state (D-23) |
| **`ILastKnownCardProperties`**, **`ICurrentCardProperties`** (`ICurrentRefProperties` through a reference) | read-only views: last known, and current | **card authors** | one evaluation |

**Card authors never touch a `Card`** (D-40). They name a card by a reference and exchange it for
properties, and judge a card handed to them now through its current view. That is the end state: today
contexts, events, attacks, watchers, the players' zone queries and engine callbacks still hand card code
live `Card` objects, so the getter accepts either. [§7's "Card code holds no
`Card`"](#card-code-holds-no-card-d-40) converts each channel; `event.card` becomes a reference at its flip,
together with the channels card code compares it with (D-28, D-40), rather than card by card in phase 4.
Card code sees references only as `ICardReference`, which has no members, and the
`forceteki/no-lki-engine-access` lint rule refuses the engine-side members in card files (step 3.1, second
review).

```ts
const props = cardStates.getLastKnownProperties(context.event.card);
if (props.isUnit() && props.wasInPlay()) {
    /* props.power is reachable only here */
}

// whether the card is in play now is asked of the current view
const survived = cardStates.getCurrentProperties(context.source).isInPlay();
```

`wasInPlay()` asks about the represented moment, so it is true for a unit that left play. Whether the card
is in play now is asked of the current view, whose `isInPlay()` means what it means on `Card` (D-37).

**Two views, each answering about one moment** (D-37). The last-known view (`ILastKnownCardProperties`,
from `getLastKnownProperties`) holds characteristics only, as of the moment the reference represents.
The current view (`ICurrentCardProperties`, from `getCurrentProperties`) holds the card as it is now,
presence included. The call names the moment, so a reader can see which one each line reads.

A reference can name a copy that no longer exists: the card has since re-entered play or moved into a
hidden zone (SWU 8.5.4). That copy is gone, so it is nowhere. Through a reference the current view is
`ICurrentRefProperties`, which answers presence (in play, attached, a resource, its zone, in an attack),
with a former copy in none of them, and narrows to the full view with `isSameCopy()`, as the in-play guard
narrows a unit to its stats. Characteristics, kind checks and abilities need that narrowing, because the
copy they would describe no longer exists. A `Card` is always its own current copy, so asked about one the
getter returns the full view directly.

```ts
const now = cardStates.getCurrentProperties(context.event.cardRef);
if (now.zoneName === ZoneName.Discard) { … }      // a former copy is in no zone
if (now.isSameCopy() && now.hasWhenPlayedAbility()) { … }
```

*Revised 2026-12-12:* the reference's view answered only whether the copy was in play, attached or a
resource, and `isSameCopy()` or `asSameCopy()` narrowed it before any other presence read. Presence now
needs no narrowing, and `asSameCopy()` is gone.

**And three backings** (D-25, D-26). Each class is named for its view first and its backing second:

- `LastKnownFromRecord` — the last-known view of a card that left play during the current action, from
  its record. The record is immutable; the view is not retained (D-16).
- `LastKnownFromCard` — the last-known view of every other card: it has no record, so its last known
  characteristics are its current ones, read from the live card.
- `CurrentFromCard` — the current view of a card's current copy, always the live card.
- `CurrentOfFormerCopy` — the current view through a reference to a copy that no longer exists. It
  answers presence as nowhere (not in play, attached, a resource or in an attack, and in no zone), and
  refuses everything else.

The two card-backed classes share every read through their abstract base, `ViewFromCard`, and add only
what their view needs: the in-play guard, the narrowing types, and for the current view, presence. Each
class holds the members of every kind of card, declares that it implements every kind's interface, and
the view interfaces decide which members a caller can reach. The views are cheap and must not be
retained.

The getter builds the views; the registry only stores references and records. For the last-known view
the getter picks the backing: a record exists → from the record; otherwise → from the card. The current
view is from the card, or `CurrentOfFormerCopy` for a copy that no longer exists. Because one backing is
immutable and the others always read current state, **no cache invalidation is needed anywhere**. A card
that has not opted in always reads from the card, as its current copy (D-35).

**Records** are written when a card leaves play, or moves from a visible zone to a hidden one (R4). Each
is staged at the event window's `preResolutionEffects` step, so everything leaving in one window is
recorded before any of it moves, and committed just before the event's handler runs, so an event that
never resolves leaves none (D-30). They are keyed by `(card, identity)`, so several identities coexist
within one action (SC-13). They are flushed at the action boundary, because no ability resolution spans
one (D-20), and cleared on rollback (D-29). An identity keeps the first record it gets within an
action, which is the one its departure's triggers need (register §B). There are no tombstones: D-21
added them so a stale read would throw, and D-39 removed them, because they cannot tell a stale read from
a legitimate one.

**Two axes govern what a reference can answer:**

| | identity matches | identity stale |
|---|---|---|
| **record exists** | recorded values | recorded values |
| **no record** | live values | **throws** (orphaned) |

A flushed record leaves nothing behind, so a later read of a still-current identity reads the card as it
is now (D-39).

**What the default answers (D-37 to D-39).** The last-known view answers about the moment its reference
represents: the instant of departure if the card left play during the action, and now otherwise. It
holds what SWU 8.11.1 lists: attributes, controller, modifiers, damage, exhausted status, upgrades, and
for an upgrade the card it was attached to. The location that is a characteristic is `arena`, the arena
the card was in. Presence is only on the current view: `isInPlay()`, `zoneName`, `zone`, whether the
card is attached, a resource, attacking or defending, its `activeAttack`, and `isSameCopy()`. A copy that
no longer exists answers it as nowhere (2026-12-12). A question about now therefore
cannot be asked of the last-known view: it does not compile. A selector's candidate always reads the present (D-38), and a
still-current identity whose record was flushed reads the present instead of throwing (D-39).

D-37 replaced D-31, under which one view answered every question, location included, about the moment it
represented. The behavior-delta audit showed that every presence read of a card that had left play
wanted the present (register §G.2). D-37's first form (2026-11-05) kept one view and made its presence
members read now. Its revision (2026-11-18) moved them onto the current view, because a reader could not
tell from a call which moment a member answered about.

**Dereference is engine-only, and nothing calls it yet.** `ICardStateInternal.deref(ref)` returns the
live card, or `null` when the reference names an identity the card has since left. The original design
had the framework call it at the system boundary, so that a stale reference would fizzle (D-6, D-7). That
was **not built**: an audit showed it would break 23 events that are meant to outlive their subject's
identity (D-34, SC-21). Legality still comes from `canAffect` and `checkEventCondition`, as it did
before this work.

> **Status.** Two parts of this design are not built:
> - the identity fizzle above, which was dropped;
> - `event.card` holding a `CardRef` (D-28), which comes at D-40's flip
>   ([§7](#card-code-holds-no-card-d-40), C8), not in phase 4.
>
> The registry, `CardRef`, both views and their backings, the getter, the opt-in flag and the record
> lifecycle are built. Step 3.1 (#3187, merged 2026-12-01) built the full properties surface (D-36) and
> the defaults of D-37 to D-39. How a selector receives its candidate was decided on 2026-12-10 (D-38: its
> current view) and is built by the switch, one PR after the sweep of SOR and SHD. See
> [Decided but not built](#decided-but-not-built).
>
> The default is known to answer wrongly in one shape of read: a card read in the zone it went to, in
> the action it left play, outside a selector. The review of 2026-11-17 found three cases (F1 to F3,
> register §B.3), none of which any card hits yet. Step 3.1 proposes a fix for each.

---

## 2. Decision log

Rows are in the order they were recorded, not numeric order: D-32 to D-40 follow D-19. A decision that is
still waiting for an answer has the status **Open**.

| ID | Question | Decision | Status |
|---|---|---|---|
| D-0 | Does the LKI registry need to be rollback-safe / tracked state? | **No — transient**, but it must be *cleared* on rollback (D-29). An earlier formulation ("every snapshot is taken against a clean registry") was wrong: mid-action rollback is a first-class path, so what matters is that every **restore** leaves a clean registry. Undo remains out of scope as a feature. | Decided |
| D-1 | Is a snapshot a materialized value, or a reference? | **Reference handle** ("Model B"). Property reads dispatch through the registry at read time: read through to the live card while it is current, serve a frozen footprint once it has departed. | **Superseded by D-18** — the registry and read-through dispatch are retained, but authors hold materialized values rather than references |
| D-2 | Support on-demand point-in-time capture (`pin()`)? | **Deferred.** Scope is "current state, or last known state if departed". See special-cases D-2. | Deferred |
| D-3 | What discriminates a frozen read from a live read? | **Nothing — every property is a characteristic of the represented moment.** An earlier draft carved out "location" as a separate always-live category; **superseded by D-31**. A live accessor's represented moment *is* now, so `zoneName` / `isInPlay()` answer currently for it and answer as-of-capture for a footprint. | **Superseded by D-31**, and D-31 by D-37, which restores the split in [D-3 in detail](#d-3-in-detail) |
| D-5 | Is "left play" the same event as "became a new copy"? | **No — two independent lifecycle events.** See below. | Decided |
| D-6 | Who converts a reference back to a live `Card` for game systems to mutate? | **Automatic at the system boundary.** Card implementations pass references; the framework dereferences internally and fizzles when the identity no longer matches. Preserves "correct by default" and matches today's behavior, where fizzling already happens invisibly via `canAffect`. | Decided, except the identity-fizzle, which is **not built** — see D-34 |
| D-7 | *Where* exactly does the automatic dereference happen? | **Superseded by D-28.** References are carried on the event and dereferenced late — at `checkEventCondition` (fizzle) and `eventHandler` (mutation) — not at `generatePropertiesFromContext`. `properties.target` still holds live cards during generation. | Superseded |
| D-8 | Where does card identity live, and what is its value representation? | **Universal counter on `Card`, plus registry-vended interned references.** See below. | Decided |
| D-9 | Is a `Proxy` pass-through viable for migration? | **No — ruled out entirely**, including as a measurement tool. See below. | Decided |
| D-10 | How is the properties type hierarchy expressed? | **Hybrid** — hand-write the type-guard signatures, derive the data surface from existing card interfaces via mapped types with a "characteristics only" filter. Refined by D-26 (two concrete types) and D-27 (in-play split). | Decided |
| D-11 | Is identity-aware equality a deliberate behavior change? | **Yes — identity-aware equality is the default.** Rules-correct per SWU 8.5.4, already hand-rolled at 75 sites, and low-risk because most comparisons occur within a single ability resolution. See below. | Decided |
| D-12 | Which engine internals need *physical-card* identity rather than card identity? | **Deferred** — expected to exist, but needs investigation. See special-cases D-12. | Deferred |
| D-13 | Do footprints capture the full derived characteristic set, or an enumerated subset? | **Enumerated subset.** Nuances must be explicitly considered whenever a new field is added — see below. | Decided. D-36 fixes the subset: every characteristic the interface exposes |
| D-14 | What happens when a read cannot be served? | **Throw.** Applies to uncaptured fields and to orphaned references (case ④). Dereference failure is *not* an error — it fizzles (D-6). In-play-only properties are additionally guarded at compile time (D-27), leaving the throw as a runtime backstop. | Decided |
| D-15 | Shape of location queries on a handle (`currentZone` vs `isStillInPlay()`) | **Superseded by D-31.** Location is a characteristic of the represented moment, read from the properties object like any other. No separate live-query API is needed in card code. | **Superseded by D-31** |
| D-16 | Is a reference an independent copy, or a lookup into the live registry? | **A lookup.** A reference holds only `(card, identity)` and carries no data, so it is a *name*, not a *value* — with direct consequences for retention. D-18 then moved card authors onto values; D-25 refined *how* those values are backed. | Decided |
| D-17 | Are footprints mutable once minted? | **No — deeply immutable.** Collection reads return frozen collections or defensive copies. See below. | Decided |
| D-18 | Do card authors hold references or materialized values? | **Values.** This revises D-1. Authors extract a properties object and read from it; the reference itself is an opaque token. See below. | Decided |
| D-19 | How is extraction expressed? | **An external getter keyed by the reference** — `cardStates.getLastKnownProperties(cardRef)` — not a method on the reference. | Decided |
| D-32 | Vocabulary for the stored state | **"record" / "recorded"**, not "captured" or "snapshot". "Capture" is an SWU game mechanic and "snapshot" belongs to the undo system, so either would be ambiguous in this codebase. "Discard" is avoided for the drop operation for the same reason. | Decided |
| D-33 | How does a card implementation obtain the getter? | **A third parameter on the setup methods** — `setupCardAbilities(registrar, AbilityHelper, cardStates)` — since setup is the only point at which it is relevant. Non-migrated cards are unaffected, because TypeScript permits an override to declare fewer parameters than its base. | Decided |
| D-34 | Is the automatic identity fizzle built — D-6's "fizzles when the identity no longer matches", and the `deref` in `checkEventCondition` from D-28? | **No.** A log-only audit across the full suite (9,633 specs) compared each card-targeted event's target identity when the event was created with its identity when its condition is checked. It fired **23** times, and every hit is an event that is *meant* to resolve after its subject has moved on: 20 `onCardReadied` events from `ResourceCardSystem` (put a card into play as a resource, then ready it — Superlaser Technician, and a Clone of it) and 3 `onBountyCollected` events from Spare the Target (collect a bounty on a unit it has just returned to hand). A blanket fizzle would break all of them. The seam was also wrong: seven systems override `checkEventCondition`, so the universal place is `GameSystem.updateEvent`. If a check is wanted later it should ship in shadow mode first, with an explicit way for an event to declare that it follows its subject (SC-21). Today's real protection is `Attack`'s own guard and the engine dropping delayed effects when their target leaves play, which has one known hole — `WhileSourceInPlay` effects, a confirmed bug for Maul (SC-18, register §B.1). | Decided |
| D-35 | How does a card opt in to last known information, and what does a card that has not opted in get? | **`Card.usesLkiRegistry`** (public, default `false`) selects the getter passed to the card's setup: `game.cardStates.forCard(card)` returns the registry-backed getter for an opted-in card and a **live-only** getter for every other. The live-only getter reads the card as it is now — it never consults records, tombstones or identity, so a reference to an earlier identity reads the card instead of throwing. That is what lets every card's reads be rewritten through the getter before the card is migrated, with no change in behavior. `getIdentity` works for every card either way, because identity does not depend on the timeline. When one card runs another's setup (Clone, copied triggered abilities) the getter follows the card whose *code* is running, not the card receiving the abilities. The flag is transitional and is removed in phase 4. | Decided |
| D-36 | How much of the `Card` surface must the properties object cover before the sweep (phase 3), and how is it built? | **Every member card code reads, apart from engine machinery, written by hand, under `Card`'s names.** The interface had 19 members where card code reads about 76 (§3.20), and a read can be rewritten through the getter only if its member exists. The five questions of [step 3.1](#31--widen-the-properties-surface), answered: (1) **Coverage:** every member in §3.20's categories except engine machinery, so the sweep can rewrite every read. (2) **The recorded side:** every *characteristic* the interface exposes is recorded at departure, so a card that opts in never meets a field that was not recorded. Presence members are never recorded: they are only on the current view, which reads the live card (D-37). Register §G.2 lists the characteristics read on departed cards. (3) **Names:** `Card`'s (`isUnit`, `isUpgrade`, `isNonLeaderUnit`, `isBase` …), so most rewrites only swap the receiver; `isUnitCard` and `asUnitCard` become `isUnit` and `asUnit`. D-37 adds: the in-play guard is `wasInPlay()` / `asInPlay()` on the last-known view (the asserting form was `asWasInPlay()` until 2026-11-19) and `isInPlay()` / `asInPlay()` on the current view, where `isInPlay()` means what it means on `Card`; and `arena` is new. The last-known family is named for its moment: `ILastKnownCardProperties`, `ILastKnownUnitProperties` and so on (`ICardProperties`, `IUnitProperties` until 2026-11-19). (4) **Built by hand:** under D-37 every member is one of three kinds — a characteristic on both views, a presence member on the current view only, or excluded — which a mapped type would have to restate member by member, and hand-writing keeps mutators and engine machinery out by construction (D-28). The spike step 3.1 proposed was not run; this requirement settled it. (5) **Kinds:** on the current view, `isInPlay()` means for every kind what it means on `Card`, and on the last-known view `wasInPlay()` asks the same about the represented moment. Card, unit and upgrade come first, with `parentCard`, `parentUnit` and `parentCardController` recorded for upgrades; other kinds follow when a read needs them. | Decided 2026-11-05. Built 2026-11-16 (step 3.1), with bases as a kind as well |
| D-37 | Which reads default to last known information, and which to the present? | **Characteristics default to last known information; presence reads the present. Each is read from its own view, and each view answers about one moment.** Card implementers are not expected to know when last known information applies, so the default has to be right nearly everywhere and the exceptions few and named. The **last-known view** (`getLastKnownProperties`, `ILastKnownCardProperties`) is the default. It holds characteristics only — what SWU 8.11.1 lists: attributes, controller, modifiers, damage, exhausted status, upgrades, and for an upgrade the card it was attached to (the Gar Saxon ruling) — as of the moment its reference represents. The **current view** (`getCurrentProperties`, `ICurrentCardProperties`) holds the card as it is now: the same characteristics, and presence — `isInPlay()`, `zoneName`, `zone`, `isAttached()`, `isResource()`, `isAttacking()`, `isDefending()`, `activeAttack`. Through a reference it is `ICurrentRefProperties` until `isSameCopy()` confirms the copy still exists (2026-11-19); that view answers presence, with a copy that no longer exists nowhere (2026-12-12). Presence is not on the last-known view, so a question about now does not compile there, and the call names the moment each read answers about. The last known location is a characteristic of its own, `arena`. D-27's guard is `wasInPlay()` on the last-known view; `isInPlay()` keeps `Card`'s meaning on the current view. Measured by the behavior-delta audit (register §G.2): every one of the 30 presence reads of a departed card wanted the present, and the five characteristic answers that change are each correct or without effect. Two exceptions need an explicit present read (register §F.1). Supersedes D-31, and restores the split in [D-3 in detail](#d-3-in-detail). See [below](#d-37-to-d-39-in-detail--the-default-measured). | Decided 2026-11-05, revised 2026-11-18: the first form kept one view and had its presence members read now, which left a reader unable to tell from a call which moment a member answered about. Built 2026-11-16 (step 3.1); the revision built 2026-11-18 |
| D-38 | What does a selector's candidate read? | **The present.** The card a selector callback is asked about — in `cardCondition`, `matchTarget`, `attackerCondition` or a cost adjuster's match — comes from a live zone query, so it never consults records or tombstones. Only the candidate: other cards the callback reads, such as `context.source`, follow D-37. The audit found 25 candidate reads that would have thrown, and two whose answer would have changed. **How the candidate reaches it (decided 2026-12-10): as the card's current view, named `…Current`.** The engine hands a selector callback the candidate's current view, `cardCondition: (cardCurrent) => cardCurrent.isUnit() && cardCurrent.cost <= 2`. The view is compared by copy (`is()`, `isOneOf()`; a selector leaves out the ability's own card with `excludeSelf: true`), is handed on as `.ref`, reaches the cards related to it as references or through questions it answers itself (`parentCardController`, `isAttachedTo()`, `hasUpgrade()`), and narrows by the selector's own filters. Card code's own zone filter (F2) takes its cards from the zone and, for now, reads them directly, as the live `Card`, which answers about the present. Until one PR after the sweep of SOR and SHD switches every set at once, the candidate is the live `Card` too, read directly. Both direct reads are interim (D-40): the switch ends the candidate's, and the present switch hands a zone's cards over as current views as well ([§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40), C5). | Decided 2026-11-05; mechanism decided 2026-12-10 (design B), the candidate named `currentCard` until 2026-12-11 and `cardCurrent` since. The present-state read, `getCurrentProperties`, built 2026-11-16; since D-37's revision it returns the current view. Option (b), `getCurrentProperties(card)` in every selector callback, required by a lint rule, was decided on 2026-12-03 and reverted on 2026-12-10 with its rule; the candidate was then read directly as a `Card` while review settled (a). The engine marking reads during selection was rejected because the same call would quietly answer about a different moment inside a selector. The review's (c) changed 26 answers in the suite, none for the better. See [step 3.1](#31--widen-the-properties-surface), "The decision". F2's direct read made interim by D-40 (2026-12-12). |
| D-39 | What does a read of a tombstoned identity return? | **The card as it is now. Tombstones are dropped.** A tombstone cannot tell a reference held past its action, the bug D-21 targets, from a card someone has picked up again from the zone it went to, because interning makes the two the same reference. The audit found 55 legitimate reads in 41 card files that the throw would have broken: discard-pile selectors, triggers on a card played back from the discard pile, a leader reading itself after its unit side was defeated. Reading the present is today's behavior, so nothing regresses. What D-21 guarded becomes guidance (requirement 11, SC-20). The orphan throw stays (D-14, case ④). Supersedes D-21. | Decided 2026-11-05. Built 2026-11-16 (step 3.1) |
| D-40 | May card code hold a live `Card`? | **No. Card code never holds a `Card`.** That is the end state, and it overrides other goals unless there is a very strong reason. Every card the engine hands card code converts where it starts. A card that card code *names* (the ability's own card, a chosen target, a paid or prompt-selected card, every card field of an event, the attack's attacker and defenders, a watcher entry's card, a player's base, a created token, a damage or defeat source, an adjuster's or a restriction's own card) is an interned reference to the copy the object is about, bound at that moment. A context's cards, and a creation event's tokens, then follow a move their own ability or event makes, so a card an ability plays or returns to hand is named as it arrived. A card handed over to be *judged now* (a selector's candidate, a zone query's cards, the cards card code's own zone filter takes, the card of each engine callback evaluated per card) is its current view, as D-38 decides for candidates. History a watcher keeps is a reference plus values recorded at the event. `Player`, `Game` and `Attack` stay live engine objects (`activeAttack` returns the live `Attack`), and their card-valued members follow the same rules. `this` stays the card, fenced to the class's own members by a lint rule. Reading a selector's candidate, or a card taken from a zone (F2), directly as the live `Card` is interim. Each channel is first retyped while it still holds the card, which changes nothing at run time; one PR then makes every reference channel hold references, the only step where `===` becomes copy-aware (D-11). Systems accept references and views and keep following the card (D-34); the engine itself keeps handing them cards. The getter's `Card` overloads go when no channel hands card code a card, which waits neither for phase 4 nor for the codemod's deletion. The codemod is deleted when the migration completes. Where the plan answers a question the maintainer has not decided (among them the base's form, a context's cards after its own ability moves them, what systems do with a former copy, and `this.game`: open questions 1, 13, 3 and 7), its answer is a recommendation, listed under [Open decisions](#open-decisions). See [§7, "Card code holds no `Card`"](#card-code-holds-no-card-d-40). | Decided 2026-12-12: the goal, that every card card code gets from an engine object becomes a reference or a view, `Attack` staying live (`activeAttack`), and deleting the codemod. The plan (§7) was proposed and revised after review the same day; its open questions are in the [open decisions table](#open-decisions). Not built. Makes D-38's direct reads interim; extends D-28 from `event.card` to every channel and types the card-facing event, which D-28 left untyped; removes phase 4's per-card switch to `event.cardRef`; proposes revising F7 (open question 3) |
| D-20 | When are footprints flushed? | **At the action boundary.** LKI is only meaningful between a trigger and its resolution, and no ability resolution spans an action boundary — so after it, any LKI read through a reference is definitionally a bug. Retention would mask those bugs. | Decided |
| D-21 | How is a flushed-but-referenced identity detected? | **Tombstones** — retain the identity key after dropping its data, so a stale read throws instead of silently reading live. Tombstones persist for the game but are **cleared on rollback** (D-29). | **Superseded by D-39** |
| D-22 | Is minting universal or opt-in? | **Universal**, and the trigger is **information loss**, not merely leaving play: an in-play footprint when a card leaves the arena, and an out-of-play footprint when it moves from a visible zone to a hidden one. Both are minted at `preResolutionEffects` (SC-14, R4). | Decided |
| D-23 | May a `CardRef` enter tracked state? | **No — refs are transient** and must never appear in undo snapshots. Tracked state stores `(uuid, identityId)` primitives and rehydrates on read. | Decided |
| D-24 | API surface: getter name, type name, relation traversal, location queries | `getLastKnownProperties(ref)` returning `IUnitProperties`; getter supplied as a **setup-time parameter**; card-valued relations routed **through the getter**; location questions asked of the game, not the properties object. See below. | Decided — the location part is superseded by D-31, and D-31 by D-37 |
| D-25 | How is the cost of materializing properties controlled? | **Polymorphic properties object**: a *live* variant holding a card reference with lazy pass-through getters, or a *snapshot* variant holding frozen captured values. No global memoization or invalidation. See below. | Decided |
| D-26 | Are the two variants one type or two? | **Two concrete types sharing one interface** — `IUnitPropertiesRecorded` and `IUnitPropertiesAccessor`, both satisfying `IUnitProperties`. Consumers that require durability (state watchers) declare the captured type explicitly. Names were provisional; they shipped as `RecordedUnitProperties` and `LiveUnitProperties` (`RecordedCardProperties` and `LiveCardProperties` for the non-unit base). See below. | Decided. Since step 3.1 a recorded view reads presence from the live card, so it is not durable either: a consumer that keeps values copies them (D-16) |
| D-27 | How are in-play-only properties (`power`, `upgrades`, `activeAttack`) exposed? | **Type-level split with a narrowing guard**, preserving the existing `isInPlay()` guards and upgrading them from runtime throw to compile-time error. `power` and `printedPower` stay distinct concepts. See SC-17. | Decided. Step 3.1 renamed the guard `hasInPlayStats()` (D-37), because `isInPlay()` means "in play now" |
| D-28 | How is the live `Card` kept out of reach of card authors? | **No live card on the event at all.** `event.card` is the single field and holds a `CardRef` whose `_card` is private. Engine code obtains the live object via a `deref` capability that is absent from the card-facing facade. Enforced by facade typing plus two lint rules; typed events are explicitly **not** a prerequisite. See below. | Decided. Extended by D-40 (2026-12-12): every channel, and a typed card-facing event |
| D-29 | What happens to the registry on rollback? | **Footprints and tombstones are cleared; the intern map survives.** Rollback restores tracked state only, and mid-action rollback is a first-class path, so without this a footprint from an abandoned timeline would be served for a re-created identity. See below. | Decided. The tombstones went with D-39 (step 3.1) |
| D-30 | When is a minted footprint committed? | **Two-phase: capture at `preResolutionEffects`, commit at handler execution.** An event that is replaced (step 3) or cancelled (step 6) never commits. Capture timing preserves simultaneity (SC-5); commit timing ensures only events that actually resolve produce a footprint. | Decided |
| D-31 | Is `isInPlay()` — and location generally — a characteristic or a live query? | **A characteristic of the represented moment**, with one name and one meaning: *"at the moment this object represents, was the card in play?"* For a live accessor that moment is now; for a footprint it is the capture instant. Supersedes D-3's characteristics/location split and D-15/D-24's "ask the game" rule. See below. | **Superseded by D-37** |
| D-4 | How is current location expressed on a handle? | **Resolved by D-15, D-24 and D-27.** Location questions are asked of the game, not the properties object; the properties object exposes `isInPlay()` only as a type-narrowing guard. | Decided |

### Decided but not built

The log above records what was decided. This table records where the code stops short of it. The review
for the handoff compared each *Decided* row with the code: rows not listed here are built as written,
apart from the naming differences in the [terminology table](#terminology).

| Decision | What exists | What does not |
|---|---|---|
| D-6, D-7, D-28 and requirement 6 — a stale reference fizzles at the system boundary | `deref` on `LkiRegistry` and `ICardStateInternal`, returning `null` for a stale identity. One spec calls it | **Dropped (D-34).** No system calls it, and `checkEventCondition` is unchanged |
| D-28 — `event.card` is a `CardRef`, with no live card on the event | `CardRef` hides its card. `event.cardRef` is bound at seven call sites (phase 2, item 1). The getter accepts a `Card` or a `CardRef` | D-40's flip (§7, C8), not phase 4. Today `event.card` is a live `Card` |
| D-28 — two lint rules enforcing the facade | — | For the typed channels, and by shape for `context.target` and `targets`, at D-40's typing (C6); for every set at D-40's gate (C11) |
| D-8 — an identity counter on every card | `Card.identityId` is total and never throws. Units, upgrades and leader units have the real counter | Event cards, bases and Force/Credit tokens report a constant — deferred: phase 4, or a behavior step after D-40's flip (D-40's open question 11; a TODO on `Card.identityId`) |
| D-11 — identity-aware equality across the ~359 `===` sites | References are interned, and Mon Mothma uses them | It takes effect at D-40's flip (C8), for every reference channel at once |
| D-24 — the getter reaches every setup entry point | `setupCardAbilities`, `setupLeaderSideAbilities` and `setupLeaderUnitSideAbilities` | `setupStateWatchers`, because watchers keep their own extracts (D-16) |
| D-22 — a record for every departure that loses information | Records at the seven capture points, plus visible → hidden moves (R4) | Unverified for engine paths no spec exercises. The assertion that would check it fails 27 specs, all of them test-harness moves (register §G.1) |
| D-20 — flush wherever no trigger can still be pending | Between actions, and at each phase start | The end of the action phase, and after the phase-start and phase-end windows — phase 2, item 4 |
| D-38 — a selector's candidate reads the present | `getCurrentProperties` on both getters returns the current view, the card as it is now (step 3.1). The groundwork for handing it to a selector ([#3247](https://github.com/SWU-Karabast/forceteki/pull/3247)): comparison by copy and the questions about related cards and abilities on the views, `excludeSelf` on selectors, constant abilities and attacks, references accepted by the watcher queries and `canAttach`, the `Candidate` type, the codemod's `--switch` mode, and the two lint rules, off | The switch, in one PR before the sweeps resume ([step 3.1](#31--widen-the-properties-surface), "The decision"): the engine hands every selector callback the view, the codemod's `--switch` mode rewrites every set, and the lint rules go on. Until then card code reads the candidate from the `Card`, which is the present. Card code's own zone filters (F2) keep reading the live `Card` after the switch, until D-40's present switch (C5). |
| D-40 — card code holds no `Card` | The references, the views and the getter; the switch's groundwork ([#3247](https://github.com/SWU-Karabast/forceteki/pull/3247)); the temporary notes at the channel APIs | Everything in §7, ["Card code holds no `Card`"](#card-code-holds-no-card-d-40): C0 to C13 |

### D-5 in detail — two independent lifecycle events

This corrects an earlier conflation. Leaving play and losing copy identity are **orthogonal**:

| Event | Trigger | Consequence |
|---|---|---|
| **Footprint mint** | Leaving *play* (arena → anywhere) | Characteristics frozen per SWU 8.11.1 |
| **Copy identity break** | Re-entering play, **or** entering a hidden zone (Hand / Resource / Deck) | Old handles no longer resolve |

Verified against
[InPlayCard.initializeForCurrentZone](../server/game/core/card/baseClasses/InPlayCard.ts) and
[EnumHelpers.isHiddenFromOpponent](../server/game/core/utils/EnumHelpers.ts): only `Hand`,
`Resource` and `Deck` are hidden. **Discard and Capture are visible zones, so arena → discard
preserves copy identity.**

Therefore a unit defeated into the discard is simultaneously:

- **Historical** in its characteristics — `power`, `upgrades`, `controller` resolve to the
  footprint, per 8.11.1 ("a snapshot of its status immediately before it left play")
- **Live-resolvable** — it is still the same copy, alive in the discard, so effects can act on it
- **Locatable** — its current zone is the discard

If it later moves to hand, is played, or is resourced, its copy id increments and handles held from
before stop resolving — which is exactly the fizzle behavior the rules require.

**Consequence for the design:** a footprint does *not* mean "this reference is now historical and
unusable". Footprint presence and reference validity are separate questions with separate answers.

### D-6 / D-7 in detail — dereference

Two distinct operations on a handle, which earlier drafts conflated under the word "resolution":

| Operation | Meaning | Returns | Status |
|---|---|---|---|
| **Property read** — `handle.power` | Registry serves footprint or reads through to live | a value | Settled by D-1 |
| **Dereference** — `handle` → `Card` | Recover the live object so a system can mutate it | the card, or failure | D-6 / D-7 |

Dereference is required because game systems do not read properties, they mutate:

```ts
// DefeatCardSystem.eventHandler
card.moveTo(ZoneName.Discard);

// CaptureSystem.eventHandler
event.card.moveToCaptureZone(event.captor.captureZone);
```

A footprint cannot do this, and per SWU 8.11.2 must not.

**D-6 (decided):** dereference is automatic. A card implementation passes a handle as a target
exactly as it passes a card today, and the framework converts it. If the identity no longer
matches, the effect fizzles.

**D-7 (deferred):** the seam at which conversion happens. Candidates in the current pipeline:

| Seam | Note |
|---|---|
| `generatePropertiesFromContext` | Where target properties are materialized |
| `canAffect` / `canAffectInternal` | **Where fizzle decisions already live today** |
| `addPropertiesToEvent` / `createEvent` | Event generation |
| `eventHandler` | Too late — mutation has begun |

`canAffect` is the apparent natural home, since it already decides "can this effect apply to this
card" and is what makes today's LKI-as-target pattern (SC-2) accidentally work. Confirming this
requires auditing existing systems: which ones take cards as targets, which read properties off
targets before mutating, and which (like `CaptureSystem`, see §3.8) have gaps in their legality
checks today.

### D-8 in detail — card identity

**The counter moves to `Card`.** Today `_mostRecentInPlayId` lives on `InPlayCard`, so `BaseCard`
and `EventCard` have no identity at all, and Force/Credit tokens (which are `InPlayCard`s sitting
in the Base zone) would throw if asked (§3.18). A universal counter makes identity **total**.

Increment triggers are unchanged — re-entering play, or entering a hidden zone (Hand / Resource /
Deck) — now applied uniformly:

| Card kind | Behavior under a universal counter |
|---|---|
| `BaseCard` | never moves → permanently identity 0 |
| `EventCard` | increments on entering a hidden zone |
| Unit / upgrade | as today, plus correct coverage in non-arena zones |
| Force / Credit token | works in the Base zone; no longer throws |

**Extra increments are harmless.** Every one of the 75 existing usages (§3.17) is an equality
comparison, never arithmetic. A unit going arena → discard → hand → played increments twice, and
both increments correctly mean "a different identity".

**Identity is vended as an interned reference.** The registry returns one canonical reference object
per `(card, identity)` pair. Consequences:

- `refA === refB` is automatically identity-aware, so the ~359 reference comparisons (SC-9) keep
  working, and the 75 hand-rolled pair comparisons collapse to a single `===`
- the reference is a natural registry key for footprint lookup
- identity becomes readable without throwing, removing the 6 hand-rolled ternaries and fixing the
  latent fragility in §3.19

**Constraints this imposes:**

1. **References must only ever come from the registry.** An ad-hoc constructed reference would break
   `===`. This needs enforcement — a private constructor, a factory-only API, or a lint rule.
2. **Interning needs a lifecycle.** The canonical-reference map is keyed by `(card, identity)` and
   must not grow without bound across a long game. It is *not* the footprint cache and does not
   share its flush boundary: it holds identity only, so it is immune to the stale-timeline hazard in
   D-20 and can live for the game.
3. **Mixed comparison during migration.** Partially migrated code will hold references in some
   places and live `Card`s in others, and `ref === card` is always false with no error. D-10's
   type-level separation turns this into a compile error; under D-18 the exposure is smaller than
   first thought, because card authors hold properties objects rather than either.

### D-9 in detail — why `Proxy` is ruled out

A `Proxy` wrapping the live card would intercept property reads and serve footprint values,
falling through to the live object otherwise. Its appeal was zero migration: the proxy is
structurally a `Card`, so all ~1,675 read sites and the 27 type guards keep working untouched.

There is precedent in the repo — [GameObjectUtils.ts:677](../server/game/core/GameObjectUtils.ts)
uses proxies for undo-safe records. **Note it traps `set` and `deleteProperty` only, never `get`**:
writes are rare, reads are the hot path.

Rejected for five reasons:

1. **Silent fall-through is the design.** Directly contradicts requirement 7. A missing footprint
   field yields the live value — reproducing today's bug class rather than fixing it.
2. **Identity breaks invisibly.** `new Proxy(card, …)` is a new object, so `proxy === card` is
   always `false`. Interning fixes proxy-vs-proxy but not proxy-vs-card, and because the proxy is
   type-compatible with `Card` the compiler cannot warn. This is D-8 constraint 3 made
   *undetectable*, across ~359 comparison sites.
3. **SWU 8.11.2 violation.** The proxy forwards methods too, re-exposing live ability machinery
   (`getTriggeredAbilities()`, `hasOngoingEffect()`) through what must be inert reference data.
4. **Performance on the hot path.** `get` traps are markedly slower than direct access, and the
   reads land on `cardCondition` predicates that sweep every legal target on every ability
   activation and UI legality check.
5. **Mutation forwards too.** `handle.moveTo(...)` would silently work, undermining D-6's
   controlled dereference.

A stricter variant (throw on uncaptured properties) would fix (1) but not (2), (4) or (5). Using a
permissive proxy purely as throwaway instrumentation was also considered and rejected.

**Consequence:** the type boundary must be enforced structurally. Q1 narrows to type-level
incompatibility, a lint rule, or both.

### D-10 in detail — handle type hierarchy

Handles are **not assignable to `Card`**, so the compiler enumerates migration sites and catches
the D-8 constraint 3 mixed-comparison hazard. The hierarchy is built as a hybrid:

- **Type guards are hand-written.** They are 26% of all card-member accesses (§3.20) and must
  narrow to handle types rather than card types:
  ```ts
  interface CardRef {
      isUnitCard(): this is UnitRef;
      isUpgrade(): this is UpgradeRef;
      // ~20 guard signatures
  }
  ```
- **The data surface is derived** from existing card interfaces via mapped types, so handle types
  stay in sync with card types automatically:
  ```ts
  type UnitRef = CardRef & ReadonlyCharacteristics<IUnitCard>;
  ```

The "characteristics only" filter in that mapped type is where **SWU 8.11.2 is enforced
structurally** — engine machinery and mutation methods are excluded by construction, not by
convention. §3.20 shows this costs almost nothing: card implementations touch engine machinery in
only ~0.7% of accesses.

**Types and lint are complementary, not alternatives:**

| Mechanism | Enforces |
|---|---|
| Type system | Assignability; `handle === card` becomes a compile error |
| Lint rule | D-8 constraint 1 — handles must come from the registry, never be constructed ad hoc (the type system cannot express this) |

### D-11 in detail — identity-aware equality

**Rules-correct.** SWU 8.5.4 says a card that left and re-entered play "does not regain any
modifiers or reapply any effects from when it was previously in play", with Regional Governor as
the worked example. Under physical-card equality a stale reference would still match the returned
card and effects would incorrectly reattach.

**Already the de facto behavior.** 75 sites hand-roll `entry.card === X && entry.inPlayId ===
X.inPlayId` (§3.17), and [Attack.ts:22](../server/game/core/attack/Attack.ts) maintains a
`Map<IAttackableCard, number>` purely to do identity checking:

```ts
this.targetInPlayMap = new Map(targets.filter((t) => t.isUnitCard()).map((t) => [t, t.inPlayId]));
...
// If inPlayId has changed, the target has left and re-entered play
this.targetInPlayMap.get(target) === target.inPlayId
```

Under handles this Map becomes unnecessary.

**Risk is narrower than the ~359 comparison count suggests.** Most comparisons happen inside a
single ability resolution, where identities cannot change; the behavior only differs across a
leave-and-return, which is exactly when 8.5.4 says it should. Card-keyed `Map`/`Set` containers are
mostly engine-side and keep using live `Card`s; the three in `cards/`
(`NuteGunrayPerfectlyLegal`, `FinalizerMightOfTheFirstOrder`, `LetsTalk`) build their sets from
context within one resolution. Uniqueness checks compare `title`/`subtitle` and deck operations
compare `id`/`internalName`, so neither uses reference equality.

**Expected exceptions.** Engine internals are expected to need *physical-card* identity in places —
zone membership, cleanup, ability registration, serialization. Deferred as D-12.

**Cleanup opportunity:** once both sides of a comparison are handles, the 75 hand-rolled identity
checks and `Attack`'s tracking Map become redundant. Their removal is a useful migration signal.
`Attack`'s guard itself stays (D-34, register §B.1); only its bookkeeping simplifies.

### D-13 / D-14 in detail — capture scope and failure semantics

**D-13: enumerated field set.** Footprints capture an explicit list of characteristics rather than
everything derivable from the type system. Today's `ILastKnownInformation` has 13 fields; the set
will grow as cases demand.

**This makes D-14 load-bearing.** With an enumerated set, "field not captured" is reachable, so it
must fail loudly rather than silently fall through to live state (requirement 7, and consistent
with why `Proxy` fall-through was rejected in D-9).

**Nuances to consider explicitly whenever a field is added:**

- Is it a *characteristic* (frozen) or *location* (live)? See D-3.
- Is it derived from other captured fields (`remainingHp` = `getHp()` − `damage`), and should it be
  stored or recomputed from the footprint?
- Is it a collection of cards (`upgrades`, `parentCard`)? Those are captured as **handles**, so the
  cycle in SC-4 stays lazy.
- Does capturing it cost anything meaningful at mint time? Stats fold all ongoing effects.
- Do the state watchers need it too? They keep a separate, lossier extract (SC-6).

**D-14: throw.** Three failure situations, but only two are errors:

| Situation | Response |
|---|---|
| Footprint exists but lacks the requested field | **Throw** — programming error |
| Orphaned handle: identity mismatch *and* no footprint (case ④) | **Throw** — the handle outlived its data |
| Dereference fails: identity no longer matches | **Fizzle**, not an error — this is the SWU fizzle rule (D-6) |

The third row is the important distinction. A stale handle used as a mutation target is a
*legitimate game outcome*, not a bug; a stale handle used to read a characteristic means the data
should have been there.

**Constraint:** throwing on case ④ is only safe if long-lived handles cannot routinely become
orphaned. See SC-15.

### D-16 / D-17 in detail — references are names, not values

A reference holds only `(card, identity)`. It carries no data, so resolving one is always a lookup
into the registry.

**The governing principle:**

> A reference is a **name**, not a **value**. A name is only meaningful while the registry that
> resolves it retains the binding. Anything that must outlive the registry's retention window needs
> a *value*, not a name.

This is D-1's Model A / Model B choice resurfacing at the lifetime level, and it yields a clean
rule for where each belongs:

| Scope | Representation | Why |
|---|---|---|
| Within an action | **Reference**, resolved on demand | The registry retains the binding; cheap, automatic, correct |
| Across actions | **Captured value** (`…PropertiesCaptured`) | The holder must materialize at capture time |

**How D-18 and D-25 build on this.** D-18 moved card *authors* onto values so they never have to
reason about retention. D-25 then split the value into two backings — a captured variant (frozen)
and a live variant (lazy pass-through). The live variant is name-like in that it holds a card
pointer, so the principle above still governs: only the **captured** variant is safe to retain, and
D-26 makes that a type-level requirement rather than a convention.

**This vindicates the state watchers' current design.** They eagerly extract values
(`lastKnownInformation: { traits: …, power: … }`) rather than holding a reference, which is exactly
why they are immune to the flush problem in SC-15. Their extract is *architecturally correct*, not
a wart — what is wrong with it is only that the field set is hand-picked and incomplete
(`// TODO: Add more fields if needed`). A shared, complete extraction helper would be the
improvement, not unification onto the registry.

**Two read-result nuances:**

- **Primitives are independent once read.** `const p = handle.power` materializes a number that
  survives a flush. The caller has taken a value.
- **Objects are shared references.** `handle.traits` returns the `Set` stored in the footprint;
  `handle.upgrades` returns its array. These point into registry-owned state.

**D-17 follows from the second nuance.** A caller could otherwise corrupt a footprint for every
other reader:

```ts
const traits = handle.traits;
traits.add(Trait.Imperial);   // mutates the cached footprint
```

Footprints must therefore be deeply immutable once minted, with collection reads returning frozen
collections or defensive copies. Note [getTraits()](../server/game/core/card/Card.ts) already
allocates a fresh `Set` on every call, so defensive copying is no worse than current cost. The
hazard exists today in narrower form: multiple readers of one event's `lastKnownInformation.traits`
share a `Set`.

**Consequence for tombstones (SC-15).** Tombstones do not *solve* retention — they make its failure
loud instead of silent, which is D-14's purpose. The actual fix for a long-lived holder is to
materialize a value.

### D-18 / D-19 in detail — the value model

**D-18 revises D-1.** Card authors do not hold references with property accessors; they extract a
materialized properties object and read from that. The reference is an opaque token.

Why the value model won:

- **No D-16 trapdoor.** A value cannot silently start reading live state when the registry flushes,
  so authors need no knowledge of registry lifetimes (SC-15).
- **Internal coherence.** All fields in one extraction come from the same instant — which matters
  because `power` is *derived from* `upgrades`.
- **Immutability is natural** (D-17) — the caller holds their own copy.
- **Uniform with state watchers**, which already materialize values (§3.12, D-16). Watchers stop
  being a special case.
- **The translation layer is visible**, which was the deciding factor: card authors are not expected
  to understand engine internals, so a single consistent and explicit pattern is worth ceremony.

Cost, accepted knowingly: a one-line predicate typically becomes three to five lines, including on
the ~1,600 everyday reads where no translation is actually occurring (§3.20), and on the 347 files
that read 2+ properties off one receiver.

**D-19: extraction goes through an external getter**, not a method on the reference:

```ts
const card = cardStates.getCardProperties(cardRef);   // not cardRef.snapshot()
```

*These names were the early sketch. The getter shipped as `getLastKnownProperties` (D-24), and the
symmetric bypass shipped as the engine-only `deref`, which is not in the card-facing interface.*

- The reference stays a pure token with no readable surface, so it cannot be mistaken for the card
- The lookup is syntactically visible — it reads as "ask the layer", not "ask the reference"
- The bypass is symmetric and greppable: `cardStates.getLiveCard(ref)` beside
  `cardStates.getCardProperties(ref)`
- A single generic helper covers all card kinds, rather than a `snapshot()` method on each
  reference type

**Open sub-questions:**

1. **Naming.** "LKI" is a misnomer for the common case: by SWU 8.11 it means information about a card
   *no longer in play*, but this getter serves in-play cards in the large majority of calls. Prefer a
   neutral getter name with the returned **type** carrying the semantics
   (`const card: IUnitSnapshot = cardStates.getCardProperties(ref)`).
2. **Where the getter comes from.** As a setup-time parameter alongside `registrar` and
   `AbilityHelper` (capturable as `this.cardStates`, usable from private helpers such as
   `AdmiralAckbarBrilliantStrategist.getDamageFromContext`), or from `context` (naturally current,
   but must be threaded into helpers). A setup-time parameter must be a stable facade, since setup
   runs once at card construction while the registry is per-game-state.
3. **Card-valued relations.** `parentCard`, `parentUnit` and `upgrades` are characteristics, so they
   carry the same now-versus-when-it-left-play distinction and must be read *through* the getter
   rather than off the reference. That means traversing a relation costs two lookups
   (`getCardProperties(getCardProperties(ref).parentUnit)`), across ~170 accesses. Correctness favours
   routing through the getter; ergonomics will push back.

These are resolved by D-24 below.

### D-24 in detail — the author-facing API

```ts
public override setupCardAbilities(
    registrar: IUpgradeAbilityRegistrar,
    AbilityHelper: IAbilityHelper,
    cardStates: ICardStateGetter
) {
    registrar.addWhenPlayedAbility({
        title: 'Attached unit captures an enemy non-leader unit with less remaining HP than it',
        targetResolver: {
            controller: RelativePlayer.Opponent,
            cardCondition: (cardRef, context) => {
                const card = cardStates.getLastKnownProperties(cardRef);
                const source = cardStates.getLastKnownProperties(context.source);
                const attachedUnit = cardStates.getLastKnownProperties(source.parentUnit);
                return card.isUnitCard() && card.remainingHp < attachedUnit.remainingHp;
            },
            immediateEffect: AbilityHelper.immediateEffects.capture((context) => ({
                captor: cardStates.getLastKnownProperties(context.source).parentUnit
            }))
        }
    });
}
```

- **Getter name `getLastKnownProperties`** — provisional. It names the disjunction explicitly, which
  favours visibility; the counter-argument is that D-18's premise is that authors should *not* need
  to reason about which case they got. Left as-is for now.
- **Type name `IUnitProperties`**, not `IUnitState`. `I*State` is an established convention in this
  codebase for the `GameObjectBase` tracked-state bag (`IGameObjectState`, `IPlayerState`,
  `IOngoingEffectState`, `ITriggeredAbilityState`, `IStateWatcherState`, …), which is exactly the
  concept D-23 says the properties object must **not** be. Reusing the suffix would put two
  opposite-lifetime concepts under one name.
- **Setup-time parameter.** Non-breaking: TypeScript permits an override to declare fewer
  parameters, so cards that do not need it are untouched. Two constraints: the facade must resolve
  the registry lazily per call (it is captured once at construction, but the registry is
  per-game-state and is replaced on rollback), and every setup entry point needs it consistently
  (`setupCardAbilities`, `setupLeaderSideAbilities`, `setupLeaderUnitSideAbilities`,
  `setupStateWatchers`).
- **Relations route through the getter**, accepting the double lookup.
- **Location questions are asked of the game**, per D-15's resolution: `player.discardZone.contains(ref)`,
  `cardStates.isInPlay(ref)`. Well-defined for stale references (that identity is not in play →
  `false`). This makes `cardStates` a general card-state accessor rather than a property-only getter,
  consistent with the original "getter suite over a registry" framing.

### D-25 in detail — polymorphic properties object

Eager materialization is a real performance risk in target selection. `getPower()` / `getHp()` are
not field reads — `getStatModifiers()` filters every ongoing effect, wraps each, then folds in
upgrade bonuses, Grit and Raid. Paying that per candidate card on every legality check, plus D-24's
two extra loop-invariant lookups per candidate, would be a significant regression.

A global memo cache was considered and **rejected**: invalidating it would require a state-version
signal that does not exist today, and any mutation path bypassing the decorated accessors would
leave memos silently stale — trading a performance problem for a correctness one.

**The chosen approach makes invalidation unnecessary rather than solving it.** `IUnitProperties` is
an interface with two implementations, selected by the getter:

```ts
// departed card — footprint exists
class SnapshotProperties implements IUnitProperties {
    constructor(private readonly footprint: Footprint) {}
    get power() { return this.footprint.power; }        // frozen
}

// current card — no footprint
class LiveProperties implements IUnitProperties {
    constructor(private readonly card: Card) {}
    get power() { return this.card.getPower(); }        // lazy pass-through
}
```

The invalidation problem splits, and both halves vanish:

| Variant | Why no invalidation |
|---|---|
| Snapshot | Footprints are immutable once minted (D-17); the object dies at the action-boundary flush (D-20) |
| Live | Reads current state on every access, so it cannot be stale |

**Performance returns to today's baseline.** Getters are lazy, so
`card.isUnitCard() && card.remainingHp <= 3` computes only `remainingHp` — exactly what the current code
does. Both variants can also be cached per reference without any invalidation logic, since a
snapshot is immutable and a live wrapper holds only a pointer.

**This is not D-9's rejected `Proxy`.** The distinctions are structural:

| | `Proxy` (D-9) | Live variant |
|---|---|---|
| Surface | forwards everything, including methods and mutation | explicit interface, curated read-only characteristics |
| Type | structurally assignable to `Card` | not assignable to `Card` |
| SWU 8.11.2 | re-exposes ability machinery | cannot — machinery is not on the interface |
| Identity | `proxy === card` silently false | references are separate and interned (D-8) |

**Consequence for D-16 / D-18.** The properties object is a *view* for live cards and a *value* for
departed ones. Both implement the same interface, so this is invisible at the call site — it is not
the rejected "two modes" problem. But two second-order effects follow:

- **Coherence is per-read for the live variant**, not per-extraction. Reading `power` then `upgrades`
  across an intervening mutation could yield an inconsistent pair. In practice properties objects are
  short-lived (one predicate evaluation), so this is narrow.
- **A live properties object cannot enter tracked state.** It holds a card pointer, so
  `structuredClone` would throw — a loud failure, consistent with D-23. Watchers therefore still
  need a *durable* materialization distinct from the view.

**Open: zone-gated properties.** See SC-17 — the live variant inherits the throwing behavior of the
underlying accessors, which affects §3.21's conclusion.

### D-26 in detail — two concrete types, one interface

```ts
interface IUnitProperties { … }                                    // what card authors see
class  UnitPropertiesCaptured implements IUnitProperties { … }     // frozen values
class  UnitPropertiesAccessor implements IUnitProperties { … }     // live pass-through
```

`getLastKnownProperties(ref)` returns `IUnitProperties`; consumers that require durability declare
`IUnitPropertiesRecorded` explicitly.

**This collapses what looked like a third form.** D-25 noted that watchers need a "durable
materialization distinct from the view" — but that durable form *is* the captured type. A footprint
and a watcher's stored properties are the same concept, so there are two types, not three.

**The main gain is compile-time enforcement of D-23:**

| | One polymorphic type | Two types, one interface |
|---|---|---|
| Storing a live view in tracked state | `structuredClone` throws at runtime | **compile error** |
| Watcher's declared intent | implicit | explicit in the signature |
| What card authors write | unchanged | unchanged |

**Capture becomes a named operation:** `cardStates.capture(properties): IUnitPropertiesRecorded` —
identity for an already-captured object, full materialization for an accessor. This is what watchers
call, and it is the one place the distinction surfaces for anyone outside the engine.

**A serialization form still exists, but it is mechanical.** `IUnitPropertiesRecorded` holds
card-valued relations (`parentCard`, `upgrades`) as references, which D-23 forbids in tracked state.
Watchers therefore store a state form with `(uuid, identityId)` primitives and rehydrate on read —
exactly the existing `GameObjectId` / `UnwrapRef` pattern already used for every watcher entry type.
So: two conceptual types plus one mechanical serialization shape.

**Liskov constraint.** A shared interface is only honest if both implementations answer the same way
for the same question. This is satisfied under D-27: the availability of `power` depends on whether
the object represents **in-play state**, not on which implementation is in use. A captured footprint
of a departed unit and a live accessor for an in-play unit both expose `power`; a live accessor for
a card in hand does not, and the type-level narrowing guard makes that explicit at compile time.

**Naming.** "Captured" describes state while "Accessor" describes mechanism, so the pair is not
parallel. Prefer symmetric naming — `…Captured` / `…Live`, or `…Snapshot` / `…View`.

**Interaction with D-10.** Both types derive from the same mapped-type machinery over the card
interfaces, with the "characteristics only" filter applied once and shared. Roughly 20 card
interfaces yield ~40 generated types, which is mechanical rather than hand-maintained. (Note R7:
this undercounts, because in-play/out-of-play is a third axis.)

### D-28 in detail — keeping the live `Card` out of reach

The risk: if the live card is reachable from card-implementation code, authors will use it to
"cheat" past the properties layer, reintroducing the SC-3 failure mode the redesign exists to
eliminate.

**There is no live card on the event.** `event.card` is the single card field and holds a
`CardRef`. The reference holds the card privately:

```ts
class CardRef {
    private constructor(
        private readonly _card: Card,        // nothing public to reach
        private readonly _instance: number
    ) {}
}
```

Engine code obtains the live object through a capability that card code does not have:

```ts
// given to card implementations at setup
interface ICardStateGetter {
    getLastKnownProperties(ref: CardRef): IUnitProperties;
    isInPlay(ref: CardRef): boolean;
}

// engine-only; not re-exported from card-facing modules
interface ICardStateInternal extends ICardStateGetter {
    deref(ref: CardRef): Card | null;
}
```

**This works despite events being untyped.** `TriggeredAbilityContext.event` is `any` and
`AbilityContext.events` is `any[]`, and typing them is out of scope. That does not weaken the
facade: the getter is a separate parameter whose type is independent of `event`, so a card author
simply has no `deref` to call. And because no live card is stored on the event, there is nothing
for `any` to expose.

**What untyped events do cost.** `event.card.power` compiles and yields `undefined` at runtime
(then `NaN` through arithmetic); `event.card.getPower()` compiles and throws a bare `TypeError`.
Neither is a compile error.

**Mitigation — throwing decoy accessors on `CardRef`.** Define prototype getters for the known
card property names that throw a directive message:

```ts
get power(): never {
    throw new Error("'power' is not available on a CardRef — use cardStates.getLastKnownProperties(ref).power");
}
```

Prototype-level, so there is no per-instance cost. This converts a silent `undefined` into a loud,
self-documenting failure and substitutes for the missing compile-time check.

**Two lint rules.** The config already scopes rules by path
(`files: ["server/game/**/*.ts"]` with three custom rules), so this is idiomatic here:

1. **`no-restricted-imports`** for `server/game/cards/**` — blocks importing the engine-internal
   module that exports `deref`.
2. **A custom AST rule** flagging direct member access on reference-valued expressions
   (`event.card.<prop>`, `context.target.<prop>`) inside `cards/**`, directing authors to the
   getter. [no-event-generated-tokens.mjs](../eslint-rules/no-event-generated-tokens.mjs) is the
   template — it already matches `events[<idx>].generatedTokens` with the same AST shape, and its
   header documents the team's practice of using a lint rule as a deliberate stopgap for a
   type-safety gap.

**Consequence for engine code.** ~86 sites gain an explicit `deref(event.card)` line. That is real
churn on a controlled surface, and it makes "I am now touching the live object" visible at every
point rather than implicit in a field read.

**This also resolves R1.** No generation-time `canAffect` needs to be added. `checkEventCondition`
is installed on every event by `updateEvent` and called by `EventWindow.resolveEvents` before each
handler, so putting the identity check there gives identity-aware fizzling universally:

```ts
public override checkEventCondition(event, addlProps = {}): boolean {
    const card = engine.deref(event.card);     // null if the identity changed
    if (card == null) return false;            // identity-aware fizzle
    return this.canAffect(card, event.context, addlProps, GameStateChangeRequired.MustFullyResolve);
}
```

Adding a generation-time filter would be a behavior change, since today an illegal target produces
an event that is later *cancelled*, and `ifYouDo` / `context.events` / trigger windows can observe
that difference.

> **Status (D-34).** The identity check shown above is **not built**. The rest of D-28 stands: a
> private card on `CardRef`, the engine-only `deref`, and the facade split. `checkEventCondition` also
> turned out not to be a universal seam — seven systems override it — so any future universal check
> belongs in `GameSystem.updateEvent`.
>
> *D-40 (2026-12-12)* extends D-28 from `event.card` to every channel card code gets, and types the
> card-facing event (`ICardFacingEvent`), so typing events is no longer out of scope. The engine reads
> channel values through `cardOf`, which follows the card, and `deref` stays strict. D-28's rule against
> direct reads goes on at D-40's typing (C6) and gate (C11); see [§7](#card-code-holds-no-card-d-40).

### D-20 to D-23, D-29 in detail — registry lifecycle

**D-20: why footprints are flushed at the action boundary.** LKI only arises during the resolution
of an ability, when something between the trigger and the resolution removes a card from play. No
ability resolution spans an action boundary — once the action ends, every trigger has resolved, so
a card that left play can never again be legitimately referred to in an LKI state through a
reference.

Retention is therefore not merely unnecessary, it is **actively harmful**: it would silently serve
stale LKI to code that should not be asking, masking exactly the bugs D-14 exists to surface.

The only legitimate long-lived consumers — state watchers, delayed effects, phase-long ongoing
effects and cost adjusters — must **mint and hold their own captured copies** while the data is
still available (requirement 11, D-16, D-26). They must not hold a reference and read through it
later.

An earlier draft justified the flush by rollback safety instead. That was the wrong justification:
flushing is justified by **scope**, and rollback safety is a separate concern handled by D-29.

> **Status (2026-11-05).** Superseded by D-39. The reasoning below assumes that anyone asking about a
> departed identity after the flush wants last known information. But a card that left play for the
> discard pile keeps its identity, and card code reads it there as it is now: selectors, triggers on a
> card played back from the discard pile, a leader reading itself on its leader side. The behavior-delta
> audit found 55 such reads in 41 card files that a tombstone would have turned into a throw
> (register §G.2).

**D-21: tombstones are required *because* we flush.** After a flush, a departed card whose identity
never changed (arena → discard preserves identity, §3.14) would hit the "no footprint, instance
matches" branch and be served a **live** read — SC-15's silent wrong answer. Retaining the instance
key after dropping its data makes that branch sound:

```ts
read(ref, field) {
    const fp = this.footprints.get(ref.key);
    if (fp) return fp[field];
    if (this.tombstones.has(ref.key)) throw new Error(`footprint for ${ref.key} was flushed`);
    if (ref.instance === ref.card.instanceNumber) return ref.card[field];   // soundly current
    throw new Error(`orphaned ref ${ref.key}`);
}
```

D-27 already prevents the worst version of this for in-play-only properties: a live accessor for a
card in the discard answers `isInPlay()` false, so `power` is not reachable. Tombstones cover the
ungated characteristics — `traits`, `controller`, `type` — where a torn-down ongoing effect would
otherwise produce a plausible but wrong value.

**D-29: three lifetimes, not one.**

| Structure | Contents | Flushed at action boundary | Cleared on rollback |
|---|---|---|---|
| Footprints | captured characteristics | **yes** | **yes** |
| Tombstones | identity keys only | no — must outlive the flush to be useful | **yes** |
| Intern map | canonical `CardRef` per `(card, identity)` | no | **no** |

D-39 removed the tombstones row (step 3.1).

**Why rollback must clear.** `GameStateManager.rollbackToSnapshot`
([GameStateManager.ts:143-224](../server/game/core/snapshot/GameStateManager.ts)) restores tracked
state by calling `go.setState(...)` on every `GameObjectBase`, then `afterSetAllState`. The registry
is not a `GameObject`, so it is untouched. And mid-action rollback is a first-class path —
`SnapshotManager.ts:335` has an explicit `// if we're in the middle of an action, revert to
start of action` branch. Without clearing, a footprint minted in the abandoned portion of the
current action would be served for a re-created identity:

| Step | State |
|---|---|
| Timeline 1 | X is at instance 4 carrying an upgrade, leaves play → `footprint[X,4]` has power 5 |
| Rollback | to start of the current action; the instance counter is restored (verified: `_mostRecentInPlayId` is `@statePrimitive()`) |
| Timeline 2 | X leaves play again at instance 4, this time without the upgrade — power 4 |
| Read | footprints are checked first, the timeline-1 entry is found → **5. Wrong.** |

The end of `rollbackToSnapshot`, beside the `afterSetAllState` loop, is the natural hook.

**Why tombstones must clear too.** A tombstone records "this instance departed and its data was
dropped" — timeline-dependent knowledge. After rolling back into a timeline where the card never
departed, a surviving tombstone would turn every read of a perfectly live card into a **throw**.
Converting a wrong value into a crash on a legitimate game is worse than the gap it closes.

**Why the intern map survives.** It holds only `(card, identity)` identity, which is
timeline-independent: if the replayed timeline brings a card to instance 5 again, returning the same
canonical reference is correct, because the same `(card, identity)` denotes the same identity. This
is what D-8 constraint 2 claimed for identity-only structures — true for interning, **not** true for
tombstones.

**Accepted residual gap.** Clearing tombstones on rollback loses the backstop for departures that
happened *before* the rollback point. A reference held across that boundary could then take the
live-read branch. Accepted, because such a reference is already a requirement-11 violation, and
because a false throw on a live card is the worse failure.

**D-30: footprints are captured at `preResolutionEffects` but committed at handler execution.**

An event can be dead before its handler runs by two routes, and the mint is currently unguarded at
both:

```ts
// EventWindow.preResolutionEffects — no filter on cancelled/replaced events
this._events.forEach((event) => event.preResolutionEffect());

// GameEvent.preResolutionEffect — no canResolve check
public preResolutionEffect() {
    if (this._preResolutionEffect) { this._preResolutionEffect(this); }
}
```

| Route | Where | Example |
|---|---|---|
| Replaced / cancelled at step 3 | `openReplacementEffectWindow` | [ChewbaccaFaithfulFirstMate](../server/game/cards/04_JTL/units/ChewbaccaFaithfulFirstMate.ts) — *"can't be defeated or returned to hand by enemy card abilities"* |
| Cancelled at step 6 | `resolveEvents` → `event.checkCondition()` (EventWindow.ts:289) | another event in the window makes the target illegal |

In both cases the card **survives**, but under a global registry it would carry a frozen footprint
and answer with stale characteristics for the rest of the action. Today this is harmless only
because `event.lastKnownInformation` is per-event and a dead event is never read — it never reaches
`resolvedEvents` or `context.events`, and no trigger fires for it. Centralizing removes that
isolation.

**The fix separates capture timing from commit timing:**

- **Capture** at `preResolutionEffects` into a pending map. Simultaneity (SC-5) is preserved because
  the *data* still reflects pre-window state.
- **Commit** in the `resolveEvents` loop, for each event that passes `checkCondition()`, immediately
  before `executeHandler()`. Discard the remainder at window cleanup.

A simple `canResolve` guard on `preResolutionEffect()` would fix only the step-3 route, since step-6
cancellation happens after minting.

**Note on `when` conditions.** Pass 1 is emitted before the `resolveEvents` loop, so it sees no
committed footprint. This is correct: no handler has run yet, so the card is still in play and a
live read returns values **identical** to the staged data. SC-10's determinism argument survives by
value equality rather than by source identity.

### D-31 in detail — location is a characteristic, not a live query

> **Status (2026-11-05).** Superseded by D-37; see [D-37 to D-39 in detail](#d-37-to-d-39-in-detail--the-default-measured).
> The consistency requirement below ("do not hold an LKI-eligible reference while asking a live
> question") asks card implementers to know when last known information applies, which they are not
> expected to. The cases listed as resolving on their own did not. Selector parameters do not always get
> live accessors: one for a card in the discard pile got its record, or threw. And the "did it land in
> the discard pile?" checks needed the identity check that D-34 dropped. The audit found 30 presence
> reads of a departed card, all wanting the present.

Every property, including `zoneName` and `isInPlay()`, answers about the **moment the properties
object represents**:

| Subject held | `isInPlay()` means |
|---|---|
| Live accessor (no footprint) | in play *now* — the represented moment **is** now |
| Captured footprint | in play *at capture* |

One name, one rule, identical in form to `power`. The load-bearing part is the **consistency
requirement**: ask about the subject you hold, and do not hold an LKI-eligible reference while
asking a live question.

**This supersedes D-3's characteristics/location split and D-15/D-24's "ask the game" rule.** A
separate live-query API (`cardStates.isInPlay(ref)`, `player.discardZone.contains(ref)`) is not
needed in card code. The cases previously used to justify it resolve on their own:

- **SC-12 play-origin branching** (`AFineAddition`, `GideonsLightCruiserDarkTroopersStation`,
  `APrecariousPredicament`) — the targets never left play, so the getter returns a live accessor and
  `zoneName` is current.
- **Selector params** — always live accessors; 29 of the 43 `isInPlay()` sites.

Divergence between the two readings occurs only when a footprint exists, which is exactly the LKI
case — so it is the model working, not an edge case.

**Consequence for migration.** Re-bucketing all 43 `isInPlay()` sites:

| Category | Count | Fate |
|---|---:|---|
| Selector params | 29 | Live accessor — unchanged |
| Accessor guards (`PerilousPosition`, `KillSwitch`, `Shield`, `MaceWinduVaapadFormMaster`) | 4 | Become properties guards |
| SC-11 live/frozen fallbacks (`CalculatedLethality`, `TheGreatProgenitorFirstOfTheDrengir`, `RavagerFinalImperialCommand` ×2, `MonMothmaClingingToHope`, `LattsRazziDeadlyWhipmaster`) | 6 | **Disappear** |
| **Survival checks / triggering hacks** (`PoeDameronOneHellOfAPilot`, `UnrefusableOffer`, `ReySkywalker`, `MillenniumFalconLandosPride`, `SneakAttack`, `LuthenRaelDontYouWantToFightForReal` ×2, `PunishingOne`) | ~8 | **Per-case review — must not be migrated mechanically** |

The last row is R6's real content. These sites hold an LKI-eligible reference and ask a live
question, so their behavior changes. They are workarounds for a separate triggering/rules problem —
an ability continuing to resolve after its source has been defeated — which is tracked as future
work and is explicitly **not** a case this design should accommodate.
[PoeDameronOneHellOfAPilot](../server/game/cards/04_JTL/units/PoeDameronOneHellOfAPilot.ts) is the
canonical example.

**R7's ordering constraint is accepted.** `isInPlay()` can only be declared on the kind interfaces,
not the base (declaring both is a hard `TS2320`), so `isUnitCard() && isInPlay()` compiles and the
reverse does not. Zero bad-order sites exist today, and the failure is a compile error.

**D-22: universal minting**, replacing the five scattered call sites (`DefeatCardSystem`,
`DamageSystem`, `UseTheForceSystem`, `CardTargetSystem`, `AttackFlow`). Required by "correct by
default", and affordable because the triggering transitions are rare.

**The trigger is information loss, not merely leaving play** (R4, SC-14). Two cases, both minted at
`preResolutionEffects`:

| Transition | Footprint |
|---|---|
| Leaves play (arena → anywhere) | **in-play** — full characteristics |
| Visible → hidden (discard/capture → hand/deck/resource) | **out-of-play** — reduced set |

The second case is what R4 exposed: it breaks card identity
([InPlayCard.ts:433-454](../server/game/core/card/baseClasses/InPlayCard.ts)) but is not a
leave-play, so the original wording minted nothing and left any reference bound before the move
unreadable. The reduced field set already exists as
[buildLastKnownInformation](../server/game/core/event/LastKnownInformation.ts)'s non-arena branch,
and matches D-27's not-in-play properties type.

Volume stays low: deck → hand and hand → resource are hidden → hidden (no break), and deck →
discard is hidden → visible (no break). Only discard/capture → hand/deck/resource qualifies.

Cluster minting falls out for free — attached upgrades generate their own contingent leave-play
events in the same window.

**Mint at `preResolutionEffects`, not at event generation** (R9). `UseWhenDefeatedSystem.ts:75,102`
construct defeat events for cards that are **still in play**, inside `canAffectInternal`, purely to
probe `meetsRequirements`; those events never reach an `EventWindow`. Minting at generation would
freeze a live card's characteristics from a UI legality sweep.

**Footprints carry defeat provenance.** SWU 8.11.1 lists "how the card was defeated or removed from
play" as part of LKI, and `CardsDefeatedThisPhaseWatcher` already persists
`wasDefeatedWhileAttacking`, so demand outside the event context is proven.

**D-23: references are transient.** A `CardRef` must never enter tracked state or an undo snapshot.
The layering:

| | Tracked / serialized | Transient |
|---|---|---|
| Card `uuid`, instance counter, watcher entries | ✅ | |
| `CardRef`, footprints, tombstones, intern map, ability contexts | | ✅ |

Verified that this is satisfiable: `AbilityContext` is a plain class (not a `GameObjectBase`), and
`OngoingEffect.context` is a plain field, so delayed-effect closures holding references do not
violate the rule.

**This preserves D-8's interning.** The concern that interned object identity does not survive
`structuredClone` is moot if references are never cloned. Watchers store `(uuid, instance)`
primitives plus materialized values, and rehydrate to references and a values object in
`mapCurrentValue` — the existing `GameObjectId` / `UnwrapRef` pattern.

**Watchers store a complete properties snapshot** rather than hand-picked fields, removing the
`// TODO: Add more fields if needed` friction and giving card authors one object shape everywhere.
State growth is negligible at ~10–20 entries per phase.

**Gap to fix during migration:** `IStateWatcherLKIEntry.upgrades` is stored as
`GameObjectId<IUpgradeCard>[]` — uuid only, no instance — so rehydration yields whatever instance
the upgrade is at now rather than the captured one. `CardLeftPlayEntry` gets this right by storing
`card` and `inPlayId` separately; the nested entry does not.

### D-37 to D-39 in detail — the default, measured

**Why a default.** Most card implementers are not expected to know when last known information applies,
or the rulings behind it. Left to them read by read, it would usually be forgotten, and code mixing the
two styles would confuse the next reader. So the design needs one default that is right almost
everywhere, with the exceptions recognized by the engine where it can and named where it cannot. The
default is last known information, because that is what card text that refers to a departed card
usually means.

**What the default could not be.** Before step 3.1, the registry-backed getter answered every read of an
identity with a record from that record, and threw for a tombstoned identity. That mixes two different
questions about one identity: "what was this card when it left play?" and "what is this card now, in the
zone it went to?". A card that leaves play for the discard pile keeps its identity (D-5), so both
questions name the same reference, and the getter could only ever answer the first.

**The measurement.** The behavior-delta audit (register §G.2) recorded every read, from card code, of a
card that had left play during the action or whose identity was tombstoned, across all 9,012 game specs.
It recorded the live value and the last known value side by side. With every card opted in, the design
as built would have thrown at 55 sites, and answered wrongly at 32 presence or candidate sites, in 67
card files in all.

**The three rules.** Each removes one class of failure without the card implementer having to know
about it:

| Rule | Removes | Mechanism |
|---|---|---|
| D-37: characteristics as last known, presence as now | 30 presence answers that flip | Presence members exist only on the current view, which reads the live card. The last known location gets its own name, `arena` |
| D-38: a selector's candidate reads the present | 2 candidate answers that change, and 25 throws | The candidate never consults records or tombstones |
| D-39: no tombstones | the other 30 throws | A still-current identity with no record reads the card as it is now |

Under the three rules the audit found five answers that change, all on characteristics read outside a
selector. Each is correct or has no effect (register §G.2).

**What the rules do not decide.** Two rulings ask for the present where the default gives last known
information: an upgrade asking about its own current attachment after it was defeated mid-resolution
(Darth Maul's Lightsaber, 2025-09-29), and a trait-based defeat trigger for a Clone (2024). Both are
pending specs in register §F.1, and those cards read the present explicitly when they migrate.

Card code that filters a zone itself, outside a selector, is also asking about the present. D-39 covers
it when the card left play in an earlier action, and the audit found no case in the same action where the
value differs. So card code reads those cards directly for now (F2, settled 2026-12-10). That is interim:
under D-40 card code holds no `Card`, and the present switch hands a zone's cards over as current views,
as the switch hands a selector its candidate (§7, "Card code holds no `Card`", C5).

**Two views, one moment each (the revision of 2026-11-18).** D-37's first form kept a single properties
object and made its presence members read now, while its characteristics read the record. The answers
were right at every site the audit checked, but the object mixed two moments with nothing to tell them
apart: `controller` and `exhausted` answered as the card left play, `activeAttack` and `isInPlay()` as it
is now. A reader could not tell from a call which moment a member answered about, and the split followed
SWU 8.11.1's list, which a card author cannot be expected to know. So presence moved onto a view of its
own. The last-known view (`getLastKnownProperties`) holds characteristics only; the current view
(`getCurrentProperties`) holds the card as it is now, presence included. Every view answers about one
moment, as under D-31, and the call names it. The answers did not change: the audit's getter check
gives the same result as before the revision.

The structure also catches the likelier mistake. Someone asking "did it survive?" of the default view
cannot compile `getLastKnownProperties(x).isInPlay()`; the only way to ask is the current view. Under
D-31 that line compiled and answered "yes" for a card that had just left play, and under D-37's first form
it compiled and answered correctly but gave no sign of which moment it read.

**Naming.** D-27's guard cannot be called `isInPlay()` on the last-known view. Card code uses that name
for the presence question ("did it survive?"), as `Card` does, and the question has to stay off the
last-known view. The guard is `wasInPlay()`, with `asInPlay()` as the asserting form; the tense says
which moment it asks about. On the current view the guard is `isInPlay()`, with `Card`'s meaning, and
`asInPlay()`. The asserting form is the same on both views, because it is always read after the call
that names the view; it was `asWasInPlay()` on the last-known view until 2026-11-19.

TypeScript's spelling hint points the likelier mistake the wrong way: on the last-known view,
`.isInPlay()` fails with "Did you mean 'wasInPlay'?", and `wasInPlay()` is true for a unit that just left
play. The second review of 2026-11-19 proposed declaring the presence methods there as uncallable entries
whose error names `getCurrentProperties`, or renaming `wasInPlay()` away from `isInPlay()`. A maintainer
chose to leave it as it is. The one location shape that wants last known information is setting a `zoneFilter` from a
card's zone ("in the same arena"), and that is what `arena` is for. A lint rule from step 3.4 can point
there.

One data point shaped the name. #3167 (2026-11-13) added `defeated.isInPlay()` to HK-47 on a properties
object, meaning "was it in play when it was defeated?", D-31's sense. So a developer working with
properties objects read the name as the moment. D-37's first form renamed the guard `hasInPlayStats()`,
which avoided the clash but described what the guard unlocks rather than the question it asks.
`wasInPlay()` is the question HK-47's author was asking. Both mistakes fail loudly: asking the
last-known view whether a card is in play now does not compile, and asking the current view whether a
defeated card was in play answers no on the ability's main path, which its own spec catches.

**The trade.** Card code that asks both kinds of question about one card makes two calls. That is the
cost of seeing the moment of each read. The sweep can still map each existing read by its form:
presence members go to the current view and everything else to the last-known view, a split the code
base already makes informally (`lastKnownInformation.arena` beside `card.zoneName`, §3.11). No existing
card needs a judgment call.

### D-3 in detail

A card reference answers two different kinds of question:

**① "What was/is this card?" — characteristics.**
`power`, `hp`, `cost`, `type`, `traits`, `controller`, `damage`, `exhausted`, the arena it was in,
the upgrades it had, its parent card.

Resolves to the card-copy's last known state — which, while the card is still current, *is* its
live state. One timepoint per card-copy: the moment it departed. **Correct in every ability slot,
with no slot awareness required.**

**② "Where is this card now / act on it" — present game state.**
`zone`, zone membership, and passing the card to a system as a target.

Always live. Arguably not a property of a snapshot at all, but a query about present game state
that merely uses the card as an identifier.

### Framings that were considered and rejected

- **Per-property freeze classification** — rejected; the discriminator is the *kind of question*,
  not the property.
- **Per-ability-slot timepoint** ("trigger code is frozen, effect code is live") — rejected on
  evidence. Frozen reads dominate *late* slots too (~30 sites), and
  [GarSaxonViceroyofMandalore.ts](../server/game/cards/02_SHD/leaders/GarSaxonViceroyofMandalore.ts)
  needs both within a *single* `targetResolver`.
- **Materialized value snapshots** ("Model A") — rejected; conflicts with passing references
  around, and pays full derived-stat cost on every read.

---

## 3. Insights about current behavior

### 3.1 Card properties are derived, not stored

`getPower()` / `getHp()` do not read a field.
[getModifiedStatValue](../server/game/core/card/propertyMixins/UnitProperties.ts) folds printed
values with live ongoing effects, attached upgrades, Grit (reads current damage) and Raid (reads
attacking status). `traits`, `type`, keywords and restrictions are similarly computed.

**Consequence:** when a card leaves the arena its ongoing effects are torn down, so these values
become **unrecoverable**. Any footprint must be *eagerly materialized* at capture time. This is
the fundamental constraint that makes pure lazy evaluation impossible.

### 3.2 Property access is zone-gated by assertion

[assertPropertyEnabledForZone](../server/game/core/card/Card.ts) throws when a property is read in
a zone where it does not apply. `parentCard`, `upgrades`, `inPlayId`, `damage` and others do this.

**Consequence:** reading a departed card's state is frequently a hard crash, not merely a wrong
value. This is the pressure that produced the opt-in LKI mechanism.

### 3.3 `when` conditions are evaluated twice

Trigger conditions run once **before** handlers (card still in arena) and again **after** handlers
(card has moved), deduped by `(ability, event)`. See special-cases SC-10.

**Consequence:** a `when` that reads live state is non-deterministic with respect to which pass
evaluates it. Resolving characteristics to the event moment makes `when` deterministic — this is
an argument *for* D-3, not merely a compatibility concern.

### 3.4 LKI capture is window-batched, and that is load-bearing

Capture happens at the event window's `preResolutionEffects` step — batched across every event in
the window, before any handler runs. This is what makes simultaneously defeated units snapshot at
the same instant. See special-cases SC-5.

### 3.5 Today's LKI is shallow and opt-in

- A flat 13-field struct built by three hardcoded branches (non-arena / unit / upgrade)
- `upgrades` and `parentCard` are captured as **live card references**, not snapshots
- Attached via two producers that capture at **different timepoints** (SC-1)

### 3.6 There is a second, parallel LKI system

State watchers keep their own lossier copy (`IStateWatcherLKIEntry`: traits, type, power, arena,
upgrades, with a `TODO: Add more fields if needed`), scoped to an entire **phase** rather than an
ability resolution. Unlike event LKI it **is** tracked state. See special-cases SC-6.

### 3.7 Copy identity exists but is awkward to read

`_mostRecentInPlayId` is exposed through two mutually exclusive accessors that **throw** outside
their applicable zone. Callers work around this with
`card.isInPlay() ? card.inPlayId : card.mostRecentInPlayId`. See special-cases SC-7.

**Note:** the counter is incremented on entering play *and* on entering a hidden zone, but these
are **not** two different concepts — both express the single idea "identity continuity is broken"
(a new copy per SWU 8.5.4, or information loss). Fusing them is correct. What genuinely needs
separating is *footprint minting* from *identity break* — see D-5.

### 3.8 Idiom 1 is a reference-validity check, not a location read

The "did it land in the discard?" checks catalogued in special-cases SC-12 are mostly a **hack to
enforce fizzling**: an effect targeting a card in the discard must not resolve if the card has
moved between the trigger and the effect's resolution.

Re-classifying the 8 sites:

- **Fizzle hacks (~5)** — `Bothan5NewRepublicPrisonShip`, `DisplayPiece`, `OldDakaOldestAndWisest`,
  `OneMustDestroyToCreate`, and `BogaLoyalVaractyl` (a phase-scoped variant; since rewritten by #2997,
  see SC-12). These are asking
  *"is my reference still valid?"*, not *"where is this card?"*
- **Play-origin branching (3)** — `AFineAddition`, `GideonsLightCruiserDarkTroopersStation`,
  `APrecariousPredicament`. All choose between `PlayFromHand` and `PlayFromOutOfPlay` based on
  which zone the card is being played from. These targets **never left play**, so no footprint is
  involved and read-through gives live values anyway. **Zero impact.**

The fizzle hacks decompose into two separate mechanisms:

1. **Reference validity** — is this still the same copy? Comes **free** from copy-id comparison
   under D-5.
2. **Target legality** — does the card still satisfy the ability's stated zone requirement? A
   framework concern.

**Verified that (1) and (2) are not currently enforced for these cases.**
[CaptureSystem.canAffectInternal](../server/game/gameSystems/CaptureSystem.ts) with
`fromOutOfPlay: true` only checks `card.isUnitCard()` — it does not verify the card is still in the
discard. So `Bothan5`'s manual zone check is **load-bearing**, and without it the capture would
incorrectly succeed on a card that had since moved to hand.

**Consequence:** most of Idiom 1 should become reference-validity checks rather than location
reads, which shrinks D-4's scope considerably and promotes open question 7 (handle-to-live
resolution) ahead of it.

### 3.9 Rule 8.11 adds two requirements not currently captured

From the official rules text:

> 8.11.1. Last Known Information includes the attributes of the card, the controller of the card,
> the modifiers applied to that card, the card's ready/exhausted status, upgrades attached to that
> card, **and how the card was defeated or removed from play**.

Defeat provenance is part of LKI by rule. Today it lives as *event-level* metadata
(`defeatSource`, `isDefeatedByAttacker`, `isDefeatedWhileAttacking` set by
[DefeatCardSystem](../server/game/gameSystems/DefeatCardSystem.ts)), separate from
`ILastKnownInformation`. A footprint should arguably carry it.

> 8.11.2. Last Known Information is **only reference information**. Other abilities that were on a
> card that left play are not active while resolving its "When Defeated" abilities.

A footprint must be **pure data** — it must not resurrect constant abilities or ongoing effects.
This is a hard guardrail on any implementation that forwards unknown reads to the live card object
(see open question 8, `Proxy` pass-through), which could accidentally re-expose ability machinery.

Note also that 8.11.1 scopes LKI to a card "no longer **in play**" — confirming the mint trigger is
*leaving play*, not *changing zone*.

### 3.10 Engine-supplied selector params are live by construction

In `cardCondition`, `matchTarget`, `attackerCondition` and similar, the `card` parameter is handed
in by the engine *from a live zone query*. Such a card is present by definition, so frozen state
never applies. This accounts for **~43% of all location reads** in card implementations and means
they need no migration at all.

### 3.11 The codebase already gropes toward the characteristics/location split

`ILastKnownInformation` carries `arena` — the zone it was in, frozen — as a field *separate* from a
live `card.zoneName` read. And
[AsajjVentressIWorkAlone.ts](../server/game/cards/04_JTL/leaders/AsajjVentressIWorkAlone.ts) writes
`lastKnownInformation?.arena ?? ifYouDoContext.target.zoneName`, explicitly treating them as two
different things. D-3 formalizes a distinction the code already makes informally.

### 3.12 Card authors are already hand-rolling read-through

Seven cards manually implement "use last-known if present, otherwise live" — exactly the semantics
D-1 provides automatically. See special-cases SC-11. This is the strongest evidence that D-1
matches author intent.

### 3.13 SWU 8.5 uses "copy" for two unrelated concepts

This is a **naming hazard** for the design.

**8.5.1–8.5.3 — "copy" = printed-attribute equivalence between different physical cards.**
Two cards are copies if they share all printed attributes. Used by card text like
[InspectorsShuttle](../server/game/cards/06_SEC/units/InspectorsShuttle.ts)
("for each copy of the named card in their hand"),
[JumpToLightspeed](../server/game/cards/04_JTL/events/JumpToLightspeed.ts)
("the next time you play a copy of that unit"), and
[Clone](../server/game/cards/03_TWI/units/Clone.ts) ("enters play as a copy of").

**8.5.4 — "new copy" = a new instance of the *same* physical card**, created when it leaves and
re-enters play. This is the identity concept our design needs.

Naming a handle's identity field `copyId` / `CardCopyId` would collide with the 8.5.1 sense that
card authors already use. Prefer a term like *instance* or *identity*.

### 3.14 Identity break: re-entering play, or entering a hidden zone

> 8.5.4. Whenever a card leaves and later re-enters play, it is considered a "new copy"…
> **It continues to be considered a new copy even if it changes zones.**

The rule ties identity break to **re-entering play**, and confirms that ordinary zone changes do
not create further new copies.

The engine also increments on entering a hidden zone
([InPlayCard.ts](../server/game/core/card/baseClasses/InPlayCard.ts)), which is **correct and
necessary**: once a card enters Hand, Resource or Deck, all tracking information about it is lost,
so whenever it becomes visible again it must necessarily be treated as a new instance. For all
practical purposes, entering a hidden zone amounts to becoming a new copy.

So the two triggers are:

| Trigger | Zones | Rationale |
|---|---|---|
| Re-enters play | any → arena | SWU 8.5.4, new copy |
| Enters a hidden zone | any → Hand / Resource / Deck | Tracking information lost |

Note that **Discard and Capture are visible**, so arena → discard preserves card identity: a
defeated unit in the discard is still the same instance it was in the arena.

### 3.17 Every `inPlayId` usage in the repo is an instance-equality comparison

75 sites reference `inPlayId` / `mostRecentInPlayId`: **35** in state watchers, **22** in core,
**18** in card implementations. Reviewing all of them, they do exactly one thing — compare a
`(card, identityId)` pair against another to ask *"is this the same instance?"*

> *Phase-0 inventory. Re-measured on 2026-11-01: 87 lines mention `inPlayId` or `mostRecentInPlayId`, of
> which 48 are in state watchers, 27 in core and 12 in card files. Register §E lists the card files. Two
> cards below no longer hand-roll it, and Mon Mothma has since been migrated.*

Every site hand-writes the pair comparison:

```ts
// VanguardAce.ts:28, LothalInsurgent.ts:29
cardPlay.card !== context.source || cardPlay.inPlayId !== context.source.inPlayId

// MillenniumFalconLandosPride.ts:26
entry.card === context.source && entry.inPlayId === context.source.inPlayId

// UndercoverOperation.ts:28
entry.card === card && card.canBeInPlay() && entry.inPlayId === card.inPlayId

// AsajjVentressCountDookusAssassin.ts:31, AnakinsPodracerSoWizard.ts:28
attackEvent.attacker !== context.source || attackEvent.attackerInPlayId !== context.source.inPlayId

// LattsRazziDeadlyWhipmaster.ts:37
x.card === thenContext.source && x.inPlayId === thenContext.source.mostRecentInPlayId

// ObiWanKenobiFindingWhatDoesntExist.ts (since rewritten)
!card.canBeInPlay() || card.mostRecentInPlayId === targetedCard.mostRecentInPlayId

// TheEmperorsLegion.ts (since rewritten)
unit.mostRecentInPlayId === defeatedInPlayId

// KylosTieSilencerRuthlesslyEfficient.ts:28, SalvagedBlaster.ts:30
entry.discardedPlayId === context.source.mostRecentInPlayId
```

The watchers additionally **store** the pair — `DefeatedCardEntry { card, inPlayId, ... }`,
`CardLeftPlayEntry { card, inPlayId, ... }`, `InPlayUnit { unit, inPlayId }` — which is the handle
concept, hand-rolled and duplicated per watcher.

Six sites must additionally hand-roll the zone-gated accessor workaround (SC-7):
`CardsDefeatedThisPhaseWatcher.ts:76`, `UnitsHealedThisPhaseWatcher.ts:41`,
`UnitsDamagedThisPhaseWatcher.ts:41`, `MonMothmaClingingToHope.ts` (since migrated), and
`LastKnownInformation.ts:64,81`.

**Consequences for the design:**

1. Instance identity must be a **first-class comparable value**, so all 75 sites collapse to a
   single equality check rather than a hand-written pair comparison.
2. It must be readable **without throwing**, regardless of zone (removing the 6 ternaries).
3. Watcher entry types should store a handle rather than `(GameObjectId, number)` pairs.
4. Because every existing usage is already identity-aware, making handle equality identity-aware
   is **consistent with intent** at these 75 sites — the risk in open question 2 is confined to the
   ~359 sites that compare bare card references *without* an identity check.

---

### 3.15 8.5.4 reinforces that footprints are pure data

> …does not regain any modifiers or reapply any effects from when it was previously in play.

Combined with 8.11.2 ("only reference information"), this is a second, independent statement that a
returning card must not resurrect prior state — and that a footprint must never be a live view onto
ability machinery.

### 3.16 `MonMothma` already hand-rolls the handle concept

[MonMothmaClingingToHope.ts:24-42](../server/game/cards/06_SEC/units/MonMothmaClingingToHope.ts)
tracks chosen units as explicit `{ card, inPlayId }` pairs — a hand-rolled handle — and compares
identity copy-aware:

```ts
private attackWithUnitAbility(chosenCards: { card: IUnitCard; inPlayId: number }[], ...)
...
cardCondition: (card, context) => card !== context.source &&
    !chosenCards.some((chosen) => chosen.card === card && card.isUnitCard() && chosen.inPlayId === card.inPlayId),
...
const targetInPlayId = context.target.isUnitCard() && context.target.isInPlay()
    ? context.target.inPlayId : context.target.mostRecentInPlayId;
```

The last line is also a hand-rolled workaround for the zone-gated accessors of SC-7. This card is
strong evidence for both the handle abstraction and a total, never-throwing identity accessor.

### 3.18 Only `InPlayCard` descendants have an identity counter

The class hierarchy determines which cards can express card identity at all:

| Card kind | Extends | Has counter? | Zones occupied |
|---|---|---|---|
| `BaseCard` | `Card` (via mixins) | ❌ | Base only — never moves |
| `EventCard` | `PlayableOrDeployableCard` | ❌ | Hand, Deck, Discard, Resource |
| `NonLeaderUnitCard` / `LeaderUnitCard` | `InPlayCard` | ✅ | Hand, Deck, Discard, Resource, Arenas, Capture |
| `UpgradeCard` | `InPlayCard` | ✅ | …plus Arena (attached), Base (Fortify) |
| `TokenUnitCard` / `TokenUpgradeCard` | `InPlayCard` | ✅ | Arena, OutsideTheGame |
| `TokenCard` (Force / Credit) | `InPlayCard` | ✅ | **Base**, OutsideTheGame |

Two structural problems:

1. **`BaseCard` and `EventCard` have no identity concept at all.** Any universal handle type must
   define what identity means for them.
2. **Force and Credit tokens are `InPlayCard`s that live in the Base zone**, where
   [isInPlay()](../server/game/core/card/baseClasses/InPlayCard.ts) returns `false` (it is true only
   for arenas, or Base for an attached upgrade). So `inPlayId` would **throw** for them. They avoid
   it today only because `buildLastKnownInformation`'s non-arena branch omits `inPlayId` entirely —
   meaning **LKI for non-arena cards currently carries no identity at all**, including the Force
   token captured by [UseTheForceSystem.ts:62](../server/game/gameSystems/UseTheForceSystem.ts).

### 3.19 The zone-gated accessors have produced latent fragility

[CardsPlayedThisPhaseWatcher.ts:71-72](../server/game/stateWatchers/CardsPlayedThisPhaseWatcher.ts):

```ts
parentCardInPlayId: event.card.isUpgrade() && event.card.parentCard?.canBeInPlay() ? event.card.parentCard.inPlayId : null,
inPlayId: event.card.inPlayId ?? null,
```

- Line 72's `?? null` **cannot** protect against a throw. It works only because `EventCard` lacks
  the property entirely (yielding `undefined`) while `InPlayCard` has a throwing getter — i.e. it
  depends on two different failure modes coincidentally producing the same result.
- Line 71 guards with `canBeInPlay()` (a type predicate, always true for `InPlayCard`) rather than
  `isInPlay()` (a zone check). An `InPlayCard` parent that is not in an arena would throw.

Both are symptoms of the same root cause as the 6 hand-rolled ternaries: there is no total,
never-throwing way to ask a card for its identity.

### 3.20 The properties interface is small, and card code barely touches engine machinery

Frequency analysis of member accesses on card-typed receivers across `server/game/cards/**`
(receivers: `context.source`, `context.target`, `thenContext.target`, `ifYouDoContext.target`,
`event.card`, and `card` / `unit` / `upgrade` / `attacker` parameters):

**76 distinct members, ~2,029 accesses.** The distribution is steeply power-law — the top 10
members account for ~67% of all accesses, the top 20 for ~84%.

By category:

| Category | Accesses | Examples |
|---|---:|---|
| **Type guards** | ~530 (26%) | `isUnit` 338, `isUpgrade` 50, `isNonLeaderUnit` 37, `isBase` 17, `hasCost` 19, `canBeExhausted` 14 |
| **Characteristics** | ~1,050 (52%) | `hasSomeTrait` 272, `controller` 139, `cost` 120, `title` 106, `getPower` 74, `damage` 54, `hasSomeAspect` 46, `exhausted` 40, `unique` 35, `remainingHp` 34, `upgrades` 29 |
| **Relational** | ~176 | `parentCard` 121, `isUpgraded` 29, `parentUnit` 21 |
| **Location** | ~134 | `zoneName` 78, `isInPlay` 37, `zone` 19 |
| **Attack state** | ~74 | `activeAttack` 37, `isAttacking` 23, `isDefending` 14 |
| **Identity** | ~17 | `inPlayId` 9, `mostRecentInPlayId` 5, `uuid` 3 |
| **Engine machinery** | **~15 (0.7%)** | `getTriggeredAbilities` 5, `canAttach` 5, `canRegisterTriggeredAbilities` 3, `game` 1 |

**Three consequences for the design:**

1. **The properties interface can be much smaller than `Card`.** Card implementations touch engine
   machinery in only ~0.7% of accesses, so excluding mutation and ability-registration methods
   costs almost nothing — and directly satisfies SWU 8.11.2 (§3.15). This is what makes a parallel
   properties hierarchy tractable rather than a full mirror of `Card`.
2. **Type guards must be first-class on the properties object.** At 26% of all accesses they are
   the single largest category after characteristics, so `isUnitCard()` and friends have to narrow to
   properties types, not card types. This is the main mirroring work, and D-27 adds `isInPlay()` to
   the same mechanism.
3. **Properties objects need query methods, not just data fields.** `hasSomeTrait` (272) is the
   second most common access overall, and `remainingHp` (34) is derived from `getHp()` and `damage`.
   A plain frozen record would not serve these.

### 3.21 Most `isInPlay()` calls are accessor guards, not game questions

Of the 43 `isInPlay()` call sites in `server/game/cards/**`, the majority exist to prevent a
zone-gated accessor from throwing (§3.2), not to ask a rules question:

```ts
matchTarget: (card, context) => card.isUnitCard() && card.isInPlay() && card.isAttacking() &&
    card.activeAttack.getAllTargets().includes(context.source.parentUnit),
//  ^^^^^^^^^^^^^^^ isInPlay() guards this from throwing
```

[activeAttack](../server/game/core/card/propertyMixins/Damage.ts) asserts
`assertPropertyEnabledForZoneBoolean(this._attackEnabled, 'activeAttack')`, so reading it out of
play is a crash rather than a wrong answer.

| Category | Count | Fate under the snapshot model |
|---|---:|---|
| Guards against a throwing accessor | ~17 | **Evaporate** — captured characteristics never throw |
| SC-11 hand-rolled live/frozen fallbacks | ~7 | **Collapse** — read-through removes the branch |
| Genuine "did it survive?" questions | ~19 | Need an explicit live query |

Guard breakdown: `activeAttack` / `isAttacking()` / `isDefending()` — 12 sites (`JynErsoResistingOppression`,
`Electrostaff`, `DeadlyVulnerability`, `IHaveTheHighGround`, `VelSarthaOnePathOneChoice`,
`ScionShuttleAtMorgansBidding`, `LandoCalrissianEyesOpen`, `CassianAndorLayLow`, `CloneDiveTrooper`,
`AwakenedExogorth`, `GoldLeaderFastestShipInTheFleet`, `MirajScintelTheWeakDeserveToKneel`);
`parentCard` — 3 (`PerilousPosition`, `KillSwitch`, `Shield`); `getPower()` / `damage` — 2
(`InsurgentCamp`, `MaceWinduVaapadFormMaster`).

**Consequence:** roughly 24 of 43 sites disappear rather than migrate. This is an argument for the
snapshot model independent of LKI correctness — it removes a class of defensive boilerplate that
exists only because live property access is zone-gated. Net line count in card implementations
likely decreases.

> **Correction (see SC-17 and D-27).** The conclusion above is wrong for the ~17 accessor guards.
> Those guards encode a real semantic distinction — `power` is a property of a unit *in play* (or of
> the LKI of a unit that was in play), while `printedPower` is the distinct concept for a card that
> is not in play. The guards are therefore **preserved as type-narrowing guards** in nearly identical
> syntax, and the gain is safety (compile-time instead of runtime) rather than line count. Only the
> ~7 SC-11 fallbacks genuinely collapse.

---

## 4. Measurements

Useful for sizing the migration and for sanity-checking claims. These are the phase-0 figures, taken on a
tree with 2,058 card files; the card directory has since grown past 2,080. Re-measure before relying on
one. Figures re-measured since are cited where they are used (§7, phase 3.2 and phase 4).

| Metric | Value |
|---|---:|
| `.ts` files under `server/` | 2,455 |
| Card implementation files | 2,058 |
| Card files reading card properties directly | ~1,028 |
| Direct property read sites in `cards/` | ~1,675 |
| Spec files / `describe` blocks | 2,116 / 4,221 |
| Type-guard methods on `Card` (`this is X`) | 27 |
| LKI consumers (all slots) | ~50 across ~45 files |
| — of which in `when` / `aggregateWhen` | ~21 |
| — of which in late slots (`condition`, `then`, `ifYouDo`, `immediateEffect`, `contextTitle`, `targetResolver`) | ~30 |
| Hand-rolled live/frozen fallbacks | 7 |
| Hops through `lastKnownInformation.card` to live state | **1** (Dengar) |
| Reference identity comparisons (`===`/`!==`/`includes`) | ~359 across ~323 files |
| Location reads (`.zoneName`, `.zone`, `.isInPlay()`) | 144 |
| — structurally immune (engine-supplied candidates) | ~62 |
| — genuinely affected by freezing | **~16** |
| `inPlayId` / `mostRecentInPlayId` sites | 75 |
| — in state watchers | 35 |
| — in `core/` | 22 |
| — in `cards/` | 18 |
| — hand-rolling the zone-gated accessor ternary | 6 |
| Distinct members accessed on card receivers in `cards/` | 76 |
| — total accesses | ~2,029 |
| — share taken by top 10 members | ~67% |
| — share that is engine machinery | **~0.7%** |
| Files reading 2+ properties off one receiver in an expression | 347 |
| `isInPlay()` sites in `cards/` | 43 |
| — accessor guards that evaporate under snapshots | ~17 |
| — SC-11 fallbacks that collapse | ~7 |
| — genuine live "did it survive?" queries | ~19 |

---

## 5. Requirements

1. **Correct by default.** A card implementation that does nothing special must get last-known
   state for a departed card. *D-37 to D-39 say what the default is: characteristics read as last
   known on the last-known view, while presence and a selector's candidate read the present, on the
   current view.*
2. **Eager materialization at departure.** Derived values cannot be reconstructed after ongoing
   effects are torn down (§3.1), so a footprint must be captured while the card is still in play.
3. **Window-batched capture.** Simultaneity semantics must be preserved (§3.4, SC-5).
4. **References must survive being passed around** and stored across steps within an action.
5. **Instance identity must be comparable** and available without throwing, for every card kind, so
   the 75 hand-rolled pair comparisons (§3.17) collapse to one check.
6. **References dereference back to live objects automatically** at the system boundary (D-6, D-7),
   with fizzle semantics when the identity no longer matches. *Not built — dropped by D-34. The
   engine-only `deref` exists, but nothing calls it.*
7. **No silent fallback to live state.** A read that cannot be served correctly fails loudly rather
   than returning a wrong value — this is the failure mode of the current design. *Relaxed by D-39 for
   identities that are still current. After the flush they read live, which is how a card picked up
   again from the discard pile has to be read. A reference to an identity that no longer exists still
   throws.*
8. **Incrementally migratable.** A big-bang change across ~1,028 files is not viable.
9. **Reference validity is first-class.** Most "is it still in the discard?" checks are really "is
   this reference still valid?" (§3.8, SC-12). Instance comparison answers this; the ability's own
   zone requirements remain a framework concern.
10. **Footprints are pure reference data** (SWU 8.11.2) — they must not reactivate abilities or
    ongoing effects — and are **deeply immutable** once minted (D-17).
11. **A `CardRef` must not outlive the action in which it was created, for the purpose of reading
    properties.** LKI is scoped to the span between a trigger and its resolution, which never
    crosses an action boundary. Any holder that persists beyond that — state watchers, delayed
    effects, phase-long ongoing effects and cost adjusters — must **mint and hold its own captured
    copy** while the data is still available (D-16, D-20, D-26). Identity comparison between
    references remains valid indefinitely, because the intern map survives (D-29). *Since D-39 nothing
    enforces this at runtime. It is guidance, and delayed effects are migrated by hand (SC-20).*
12. **Multiple footprints for one card must coexist** within an action, keyed by instance, with
    references bound at event time (SC-13).
13. **No global cache requiring invalidation.** Live property reads pass through to the card;
    captured values are immutable. Neither needs a state-version signal (D-25).
14. **`power` and `printedPower` remain distinct concepts** (D-27, SC-17). In-play-only properties
    are reachable only after narrowing, preserving the guard that reading `power` from a card in
    hand is an error. *Under D-37 the guard is `wasInPlay()` on the last-known view and `isInPlay()` on
    the current view.*

---

## 6. Review findings

An adversarial review (2026-09-20) verified the plan against source and found **13 issues, 8 of
them blocking**. Several invalidated claims made earlier in this document. All blocking findings are
now resolved; three non-blocking items remain, noted inline.

These are design history. R1 and R2 were closed by D-28's dereference design, and the identity check that
design relied on was later dropped (D-34), while `event.card` becomes a reference at D-40's flip
([§7](#card-code-holds-no-card-d-40), C8).
Read "Resolved" as "the design now accounts for it", and see
[Decided but not built](#decided-but-not-built) for what the code does today.

### Blocking

| ID | Finding | Affects |
|---|---|---|
| **R1** | ~~**D-7's stage-1 legality check does not exist for card targets.**~~ **Resolved by D-28.** The finding stands — `CardTargetSystem` overrides `queueGenerateEventGameSteps` (CardTargetSystem.ts:46) and pushes `generateRetargetedEvent` unconditionally at :127 and :132, never calling `canAffect`. But stage 1 does not need to be added: `checkEventCondition` is installed on every event and runs before every handler, so the identity check goes there. Adding a generation-time filter would be a behavior change. | D-7 → D-28 |
| **R2** | ~~**Dereferencing at generation destroys the information needed to fizzle.**~~ **Resolved by D-28.** `event.card` holds a `CardRef`, not a live `Card`, so the instance survives to resolution. The three-audience conflict dissolves because there is no live card on the event: engine code derefs through a capability absent from the card-facing facade. | D-6, D-7 → D-28 |
| **R3** | ~~**Mid-action rollback leaves stale footprints, and tombstones make it worse.**~~ **Resolved by D-29.** Both halves confirmed: rollback restores tracked state only (GameStateManager.ts:143-224) and mid-action rollback is first-class (SnapshotManager.ts:335). Fix: clear footprints **and** tombstones at the end of `rollbackToSnapshot`; the intern map survives because identity is timeline-independent. The residual `OngoingEffect.context` staleness is pre-existing and largely self-limiting — effects created in the abandoned portion are removed by rollback via `cleanupOnRemove`. | D-0, D-20, D-21 → D-29 |
| **R4** | ~~**SC-14's "everything else: instance does not change" is false.**~~ **Resolved by D-22/SC-14 rewrite.** Confirmed: visible → hidden increments with no mint (InPlayCard.ts:433-454), and 15 card files perform discard → hand. Fix: generalize the mint trigger from "leaves play" to "information is lost", adding an out-of-play footprint — whose reduced field set already exists as `buildLastKnownInformation`'s non-arena branch. **Traced all plausible candidates: none breaks today** (the deck → discard direction does not increment; `ChewbaccaFaithfulFirstMate` is a pre-handler replacement effect; `PurrgilUltra` returns from the arena; no watcher listens to `OnCardMoved`). Latent gap, not an active regression. | SC-14, D-22 |
| **R6** | ~~**`isInPlay()` is overloaded with two incompatible meanings.**~~ **Resolved by D-31.** There is one meaning — "at the moment this object represents, was it in play" — so no second API is needed. The real content is that **~8 sites** hold an LKI-eligible reference while asking a live question and will change behavior; they are workarounds for a separate triggering problem and need per-case review rather than mechanical migration. | D-27, SC-17, §3.21 → D-31 |
| **R8** | ~~**§3.10 and D-24 directly contradict each other.**~~ **Resolved: selector params become `CardRef`**, consistent with D-24 and D-28. §3.10's *semantic* claim stands — a selector param is always present, so LKI never applies to it — but its *migration* claim ("no migration at all") was wrong, because the parameter's type changes. Live `Card` params were rejected because they break identity comparison against refs ([GarSaxon:39](../server/game/cards/02_SHD/leaders/GarSaxonViceroyofMandalore.ts), and Boga, whose comparison #2997 has since removed) — the D-8 constraint 3 hazard, silently. **Verified scale: 733 occurrences across 645 files**; §4's measurements and R13's sizing must be updated. *Set aside 2026-12-10:* selector callbacks read their candidate directly, and the direction under review is the engine handing them a current view (D-38). | §3.10, D-24, §4 |
| **R9** | ~~**"Universal minting on leave-play event *generation*" would poison the registry.**~~ **Resolved** in the D-22 detail section: minting is explicitly at `preResolutionEffects`, not at event generation. `UseWhenDefeatedSystem.ts:75,102` generate defeat events for in-play cards inside `canAffectInternal` purely to probe `meetsRequirements`, and those events never reach an `EventWindow`. | D-22 |
| **R10** | ~~**A fourth SC-13 invariant is missing: footprints can be minted for events that never resolve.**~~ **Resolved by D-30.** Confirmed and broader than reported: `GameEvent.preResolutionEffect()` has **no `canResolve` guard** and `EventWindow.preResolutionEffects()` iterates all events unfiltered, so an event already replaced at **step 3** also mints. Real case: [ChewbaccaFaithfulFirstMate](../server/game/cards/04_JTL/units/ChewbaccaFaithfulFirstMate.ts) replaces an enemy defeat — the unit survives but would carry a frozen footprint for the rest of the action. | SC-13 → D-30 |
| **R13** | **Requirement 8 (incremental migration) is asserted, not designed.** `tsc` enumeration is completeness, not incrementality. Under D-10, the moment `event.card` changes type every consuming site goes red at once — the big-bang requirement 8 rules out. No staging mechanism is described. | Requirement 8, Q1 |

### Non-blocking

| ID | Finding | Affects |
|---|---|---|
| **R5** | **D-25's "cached per reference" contradicts "no invalidation needed."** The *choice of backing* is not invariant: cache `ref → LiveProperties` before departure, mint a footprint, and the cache serves live values forever — requirement 7's exact failure mode. Same issue without a cache for any properties object held across a departure within one resolution. | D-25 |
| **R7** | ~~**D-27 narrowing verified feasible, with caveats.**~~ **Accepted as a known constraint.** `isInPlay()` lives only on the kind interfaces (declaring it on both base and kind is a hard `TS2320`), so `isUnitCard() && isInPlay()` compiles and the reverse does not — **zero** bad-order sites exist today and the failure is a compile error. Remaining notes: `.filter()` needs an explicit type predicate to narrow elements, and D-26's "~40 types" undercounts because in-play is a third axis. | D-26, D-27 |
| **R11** | ~~**D-22 drops two non-leave-play LKI producers, and two engine consumers are uncatalogued.**~~ **Resolved — no design change needed.** (1) `TriggeredAbility.ts:205-206`'s LKI special case **dissolves**: reading `controller` through the properties object returns the footprint value automatically. Confirms engine code needs both `getLastKnownProperties` and `deref`; note the `event.card === context.source` comparison is a high-traffic engine-side ref-vs-`Card` site. (2) `TargetedCostAdjuster.ts:507` already holds **captured values**, satisfying requirement 11 — it only lies about the type (`IUnitCard[]` then, `Card[]` now), and becomes `IUnitPropertiesRecorded[]`. Not phase-long: `playEvent.costs['exploit']` is read in the same action by [CountDookuFallenJedi](../server/game/cards/03_TWI/units/CountDookuFallenJedi.ts). (3) `DamageSystem.ts:348-350`'s damage-event LKI is **redundant and can be deleted** — its sole consumer [LetsCallItWar.ts:38-39](../server/game/cards/06_SEC/events/LetsCallItWar.ts) reads only `arena`, which is correct from either the defeat footprint or a live accessor. This also moots the D-3 timepoint concern, since no consumer depends on pre- versus post-damage capture. Also: `event.defendersLastKnownInformation` is built but consumed nowhere — dead code. | D-3, D-22, SC-2 |
| **R12** | **SC-16 is specified against a card that does not exist.** "The Pointless Cycle" is hypothetical, so the test cannot "pass today" and cannot gate the migration until rebuilt from real cards. The scenario *shape* is validated (`TriggeredAbilityWindow.ts:22-27` forces the sub-window as described). | SC-16 |

### Confirmed sound

D-20's rollback premise (`_mostRecentInPlayId` is `@statePrimitive()` and **is** restored);
D-5 / §3.14 (discard and capture are visible, so arena → discard preserves identity);
SC-13 invariants 1–3 and the ordering argument (necessary, just not sufficient — see R10);
D-2's attack-LKI deferral (exactly 3 consumers, all reading `arena`/`controller`);
D-9's rejection of `Proxy` (all five reasons hold);
D-11 / §3.17 (`Attack.targetInPlayMap` is exactly the hand-rolled handle described);
§3.19's latent-fragility diagnosis.

### Also worth confirming

- `generatePropertiesFromContext` is called from **240 sites across 77 files** and re-invokes
  `propertyFactory` each time, so dereference would re-evaluate at generation *and* resolution with
  possibly differing results. A null `captor`/`upgrade`/`attacker` reaches `canAffectInternal` and
  throws — caught by `canAffect`'s `try/catch`, which calls `game.reportError`. The failure mode is
  **error reporting, not clean fizzle**.
- `CardTargetSystem.generateEvent` does **not** degrade to "no target": after `filter(Boolean)`,
  `Contract.assertTrue(target.length === 1, …)` (CardTargetSystem.ts:146-148) throws. D-7's
  "degrades with no new machinery" claim is false for this path.
- D-25's `structuredClone` backstop works only incidentally — `GameObjectBase.getObject` is an own
  arrow property (GameObjectBase.ts:170). A plain nested object would clone silently. D-26's
  compile-time enforcement is what actually carries this.
- D-17's mutation hazard is **already live**: `CardsDefeatedThisPhaseWatcher.ts:134` and
  `CardsLeftPlayThisPhaseWatcher.ts:112` store the event's `traits` `Set` instance directly into
  tracked state.
- SC-10 / D-27 interaction: a footprint exists during pass 1, so `when` becomes deterministic as
  §3.3 hoped — but conditions that return `false` on pass 1 today may now return `true`, moving the
  trigger into the earlier window and changing resolution ordering. Needs targeted tests.

---

---

## 7. Migration plan

Five phases, each its own PR (or PR series), executed in the order **0, 1, 3, 2, 4**. The governing
principle is that the **syntactic** change and the **semantic** change are separated: phase 3 is
mechanical and changes no behavior, phase 2 is engine plumbing that changes nothing for a card that has
not opted in, and phase 4 is where card behavior actually moves, one card at a time.

D-40's track, ["Card code holds no `Card`"](#card-code-holds-no-card-d-40), runs across phases 3, 2 and 4.
Two of its engine steps (C8, C9) change answers for every card at once, each after a log-only audit.

**Why phase 3 runs before phase 2.** The sweep used to follow phase 2, so that it would run against
already-correct identity semantics. That reason is gone: D-34 dropped the automatic identity check, so
phase 2 no longer changes any semantics for the sweep to run against. The two are independent in both
directions — the codemod emits `event.card` uniformly and never `event.cardRef`, and nothing in phase 2
needs the codemod — and the sweep is the PR that gets more expensive the longer it waits, since every
card PR conflicts with it (the card directory holds over 2,000 `.ts` files and gains more every week).
Running it first also means the three migrated cards that both phases touch are edited once instead of
twice. It has two prerequisites: the opt-in flag (D-35, step 3.0, **done**) and a properties surface wide
enough for the reads it will rewrite (D-36, step 3.1, **built** on the branch, not merged).

A second principle governs the engine/card split:

> **Engine changes must be behavior-preserving. Card changes are where behavior shifts.**

Concretely, phase 1's minting should replicate today's LKI capture points *exactly*, so engine-side
refactors (for example `TriggeredAbility.controllerMeetsRequirements` switching to
`getLastKnownProperties`) are no-ops and can land globally without per-card opt-in. D-22's universal
minting is a deliberate behavior change that comes later, with its own tests. R4's visible → hidden
expansion was the first such change, and landed in phase 1 with its own test. D-40's flip and the
watchers' keying by identity (C8, C9) are two more, each audited log-first.

### Phase 0 — baselines and gates ✅ complete

Merged in [#2931](https://github.com/SWU-Karabast/forceteki/pull/2931)
([`49405da2d`](https://github.com/SWU-Karabast/forceteki/commit/49405da2d2bbcef67a4180e4f8ed081cbd33e4cd)).
No production code, so this is fast to review and safe to merge immediately. Outcomes recorded in
[lki-migration-register.md](./lki-migration-register.md) §H.

| | Item | Outcome |
|---|---|---|
| 0.1 | **SC-16 regression test from real cards** | Built as `test/scenarios/lki/LastKnownInformation.spec.ts`. The hypothetical "Pointless Cycle" is **not constructible** — no card performs "when defeated → replay from discard". The real analogue, documented at [UseWhenDefeatedSystem.ts:67-71](../server/game/gameSystems/UseWhenDefeatedSystem.ts), is [Helgait](../server/game/cards/08_ASH/units/HelgaitDookuWasAVisionary.ts) re-used via [ChimaeraReinforcingTheCenter](../server/game/cards/04_JTL/units/ChimaeraReinforcingTheCenter.ts) (source stays in play) and [GrandAdmiralThrawnHowUnfortunate](../server/game/cards/04_JTL/leaders/GrandAdmiralThrawnHowUnfortunate.ts) (source defeated). Both directions are now pinned: a source still in play yields **6 then 12** (fresh reading each time), a defeated source yields **7 then 7** (one snapshot, reused). |
| 0.2 | **Characterization tests** | All 14 sites in scope already had specs. `PoeDameronOneHellOfAPilot.spec.ts:88` covers the defeated case directly; `PunishingOne` and `LuthenRael` are additionally pinned by the new LKI spec. No gaps required filling. |
| 0.3 | **Undo baseline** | Green at **8,322 specs / 0 failures**. No bespoke rollback test was needed: `undoIt` already runs every assertion, rolls back to the start-of-test snapshot, and **runs it again**, so the LKI spec doubles as the D-29 guard. |
| 0.4 | **Timing coverage** | Added a characterization test proving trigger conditions that read in-play-only state are evaluated **before** the defeat resolves (SC-10). |
| 0.5 | **Per-case migration register** | [lki-migration-register.md](./lki-migration-register.md) — 8 sections covering behavior changes, known bugs, type corrections, deletions, expected simplifications, a known-broken disabled test, legality gaps, and the baseline. |

Full suite baseline: **8,500 specs, 0 failures**, 9 pre-existing pending.

### Phase 1 — core components, proven on a handful of cards ✅ complete

Merged in [#2931](https://github.com/SWU-Karabast/forceteki/pull/2931)
([`49405da2d`](https://github.com/SWU-Karabast/forceteki/commit/49405da2d2bbcef67a4180e4f8ed081cbd33e4cd)),
with the opt-in flag following in [#3030](https://github.com/SWU-Karabast/forceteki/pull/3030)
([`19421b9f3`](https://github.com/SWU-Karabast/forceteki/commit/19421b9f3fb6f8dc6250ea814d63fb57c5367b84)).

Build the registry, `CardRef`, interning, the properties types and the getter. Cards not under test
remain unchanged; cards opt in individually.

**Delivered.** New module under `server/game/core/lki/`:

| File | Contents |
|---|---|
| `CardRef.ts` | Opaque interned reference. The card is a **private** field, so implementations cannot reach the live object through one (D-28). |
| `CardPropertiesInterfaces.ts` | `ICardProperties` → `IUnitProperties` → `IUnitPropertiesInPlay`. `isInPlay()` is declared only on the kind interface, per R7's `TS2320` constraint. |
| `LiveCardProperties.ts` | Lazy pass-through variant. |
| `RecordedCardProperties.ts` | Frozen-footprint variant, throwing on uncaptured fields (D-13, D-14). |
| `LkiRegistry.ts` | Intern map, footprints, pending captures, tombstones, with the three lifetimes from D-29. |
| `CardStateGetter.ts` | `ICardStateGetter` (card-facing), `ICardStateInternal` (adds `deref` and `forCard`), the registry-backed `CardStateGetter`, and `LiveOnlyCardStateGetter` for cards that have not opted in (D-35). |

Step 3.1 changed the module since: `CardPropertiesInterfaces.ts` has the full surface as two views, the
last-known and the current, with upgrade, base and capability kinds on each and the guard renamed
`wasInPlay()` on the last-known view; the new `CardRecord.ts` builds records; `LkiRegistry.ts` keeps no
tombstones (D-39); and the getters gained `getCurrentProperties`, which returns the current view (D-37,
D-38). On 2026-11-19 the two variant files became one class per view and backing: `LastKnownFromRecord.ts`,
`LastKnownFromCard.ts` and `CurrentFromCard.ts`, the last two sharing `ViewFromCard.ts`, with
`ViewHelpers.ts` holding the narrowing and the presence refusal they share.

**Lifecycle wiring**, all behavior-preserving because nothing read from the registry until the
first card was migrated:

- **Record** in `addDepartureRecordToEvent` ([LastKnownInformation.ts](../server/game/core/event/LastKnownInformation.ts)),
  at the points that already produced last known information: [DefeatCardSystem](../server/game/gameSystems/DefeatCardSystem.ts),
  [MoveCardSystem](../server/game/gameSystems/MoveCardSystem.ts), [UseTheForceSystem](../server/game/gameSystems/UseTheForceSystem.ts),
  and the leave-play events built by [CardTargetSystem](../server/game/core/gameSystem/CardTargetSystem.ts)
- **Commit** in [`EventWindow.resolveEvents`](../server/game/core/event/EventWindow.ts), immediately before
  `executeHandler` (D-30)
- **Drop** in `EventWindow.cleanup` for events that never resolved, scoped to that window's own events (D-30)
- **Flush** in [`ActionPhase.queueNextAction`](../server/game/core/gameSteps/phases/ActionPhase.ts) and
  [`Phase.startPhase`](../server/game/core/gameSteps/phases/Phase.ts) (D-20)
- **Clear** in [`GameStateManager.rollbackToSnapshot`](../server/game/core/snapshot/GameStateManager.ts) (D-29)

The specs for all of this are [LastKnownInformation.spec.ts](../test/scenarios/lki/LastKnownInformation.spec.ts)
(11: a source's information read while it is in play and after it is defeated, trigger timing, one card
leaving play twice in an action, defeats that are replaced or cancelled leaving no record, damage a unit
survives, a visible → hidden move, and the flush at the action boundary) and
[LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts) (5), plus the migrated cards' own specs.

**Identity.** `Card.identityId` is a total, never-throwing accessor; `InPlayCard` overrides it with
the existing `_mostRecentInPlayId` counter. Giving event cards and bases a real counter is deferred
(to phase 4, or a behavior step after D-40's flip: D-40's open question 11) and marked with a TODO — no
phase-1 card exercises it.

**Opt-in.** `setupCardAbilities`, `setupLeaderSideAbilities` and `setupLeaderUnitSideAbilities` take the
getter as a third parameter; a card that does not need it declares fewer, which TypeScript permits for an
override (D-33). Declaring it does not opt a card in: a card opts in by setting `usesLkiRegistry = true`, and
until it does it receives the live-only getter (D-35, "The opt-in mechanism" below).
`getLastKnownProperties` transitionally accepts a live `Card` as well as a `CardRef`, since events still
carry card objects until D-40's flip; the card overloads go once no channel hands card code a card (D-40,
C12).

**Cards migrated so far:**

| Card | Exercises |
|---|---|
| [HelgaitDookuWasAVisionary](../server/game/cards/08_ASH/units/HelgaitDookuWasAVisionary.ts) | `power` from a record; the same ability re-read twice in one action |
| [CalculatedLethality](../server/game/cards/02_SHD/events/CalculatedLethality.ts) | An SC-11 hand-rolled fallback **collapsing** to a single read |
| [TargetedForRemoval](../server/game/cards/07_LAW/upgrades/TargetedForRemoval.ts) | `cost` from a record |
| [AsajjVentressIWorkAlone](../server/game/cards/04_JTL/leaders/AsajjVentressIWorkAlone.ts) | Two more SC-11 fallbacks collapsing; `zoneName` as a characteristic (D-31), which step 3.1 replaced with `arena` (D-37) |
| [MonMothmaClingingToHope](../server/game/cards/06_SEC/units/MonMothmaClingingToHope.ts) | Instance identity — hand-rolled `{ card, inPlayId }` pairs become interned references |
| [HK47ExclamationDieMeatbag](../server/game/cards/05_LOF/units/HK47ExclamationDieMeatbag.ts) | `controller` from a record, and the first card to need **I2** (below) |
| [RavagerFinalImperialCommand](../server/game/cards/08_ASH/units/RavagerFinalImperialCommand.ts) | **State-watcher LKI** replaced by a registry read; a three-way SC-11 fallback collapsing; SC-17's `power`/`printedPower` split surviving intact; its arena read as `arena` since step 3.1 (D-37) |

`MonMothma` is the clearest demonstration of D-8 and D-11: it tracked which units had already
attacked using `{ card: IUnitCard; inPlayId: number }` pairs plus a zone-gated ternary
(`isInPlay() ? inPlayId : mostRecentInPlayId`). Both collapse into `CardRef[]` with a plain
`includes`, because interned references already compare by identity.

All seven read through the getter, and all but Mon Mothma set `usesLkiRegistry = true` (D-35). Mon Mothma
only calls `getIdentity`, which every card can. Another 49 card files still mention `lastKnownInformation`
(re-measured 2026-11-01), so the migration has barely begun.

**I2 implemented, earlier than planned.** Migrating HK-47 surfaced a gap in the transitional
`getLastKnownProperties(Card)` overload. Given a live card it must call `getIdentity(card)`, which reads
`card.identityId` — the identity the card is in *now*, not the one the event fired on. That is
correct for the overwhelming majority of cards, and wrong for exactly the case SC-13 describes.

The fix is small and it is the shape phase 2 generalizes: `addLastKnownInformationToEvent` binds
`event.cardRef` at capture time, while the card still is the identity the event is about. HK-47
reads that reference instead of `event.card`. `GameEvent.cardRef` is declared as an optional field,
so it is typed rather than relying on the untyped-event pattern that `lastKnownInformation` uses.

This is worth noting for phase 4 sequencing: **every card that reads a record of the event's own
card needs the event-bound reference**, not just the ones that look like they care about identity.
The transitional live-`Card` overload silently does the right thing until a card leaves play twice
in one action, so the migration cannot rely on tests to find the cases it gets wrong.

**R4 implemented.** Minting now also covers the visible → hidden transition, which breaks instance
identity without being a leave-play:

- `EnumHelpers.zoneMoveLosesCardInformation` states the condition once, and
  `InPlayCard.initializeForCurrentZone` now calls it rather than repeating the logic, so the mint
  trigger and the increment trigger cannot drift apart
- `MoveCardSystem.updateEvent` records for such moves, alongside the existing leave-play path

Verified by mutation: with the new branch disabled, the R4 test fails with *"names an identity
that no longer exists and has no record"* instead of the expected expiry error — so the test
genuinely exercises the new path rather than passing incidentally.

**Verification.** Full suite **8,503 / 0 failures**, lint clean.

The Helgait defeat test is the proof that footprints are actually being served rather than the code
silently falling back: after the defeat the unit's `upgrades` are nulled out, so a live read of
`power` would **throw** rather than return a wrong number.

**Remaining in phase 1:** none.

**D-30 verified, and a real bug found in the process.** Instrumenting the `checkCondition` branch
and running the suite surfaced five reachable cases, all of the shape "one event in a window makes
another event's target illegal":

| Spec | Shape |
|---|---|
| `Kelnacca, Solitary Master` (×2) | Two simultaneous damage instances at the same unit, so two defeats are queued for its single Shield; the second is cancelled |
| `Uniqueness rule` (×3) | A second copy of a unique upgrade/pilot enters play, defeating the older copy |

The `Kelnacca` case is now covered by a test in
[LastKnownInformation.spec.ts](../test/scenarios/lki/LastKnownInformation.spec.ts).

**The bug:** `EventWindow.cleanup` dropped staged records by iterating `this._events`, but
`removeEvent` (EventWindow.ts:140) takes events *out* of that list, and replacement events are
generated onto the original event rather than the window. So a cancelled event's staged record was
neither committed nor dropped — it survived until the action-boundary flush, where any later
`commitPending` in the same action would have promoted it. Tracing showed exactly this:
`FLUSH pendingLeft=1 keys=[90]`.

The first fix dropped **everything still staged** when a window finished, rather than trying to
enumerate which events to drop. That turned out to be wrong, because the staging area is shared by all
windows: a nested window finishing would erase records its parent had staged and was still going to
commit. Cleanup now drops only the events its own window has held (see "Review follow-ups" below).

**Mutation-verified.** With the drop removed, the test fails with `Expected 1 to be 0` — the leaked
record. Note this took three attempts: the first two assertions (reading properties, counting
committed events) passed under mutation because the action-boundary flush masked the difference.
Sampling the staged count *at flush time* is what makes the leak observable.

**Lifecycle verified by instrumentation.** Tracing `recordPending` / `commitPending` /
`dropPending` / `flushRecords` through a real defeat confirms the intended sequence:

```
record id=88 wampa instance=1     ← preResolutionEffects
record id=89 wampa instance=1
COMMIT id=88 keys=["Card_134:1"]  ← immediately before executeHandler
COMMIT id=89 keys=["Card_134:1"]
FLUSH (records=1)                 ← action boundary
END records: 0 tombstones: 1
```

**The action-boundary flush is tighter than expected.** It fires when the *acting player's* action
completes, not at the end of the round of actions. So a record written by an opponent's Vanquish is
already flushed by the time control returns — which is correct under D-20 (every trigger from that
action has resolved) but means tests must read within the same action.

**D-30's drop path was initially thought unreachable.** Two candidate routes were traced and
neither reaches it:

| Route | What actually happens |
|---|---|
| `ChewbaccaFaithfulFirstMate` replacement effect | The replacement resolves at `openReplacementEffectWindow` (step 3), **before** `preResolutionEffects` (step 5). No record is ever written, so there is nothing to drop. |
| Shield preventing a defeat | Shield prevents *damage*, not defeat. A `Vanquish` still defeats through it. |

Instrumenting the `checkCondition` branch and running the whole suite then found five cases that do
reach it — see the D-30 section above. The lesson worth keeping: guessing at candidate cards was
unproductive, and a single temporary `console.log` at the branch answered it in one run.

#### Review follow-ups

An adversarial review of the finished slice found five blocking defects. None was visible to the existing
suite, and two were crashes. They were fixed before merge, except where noted; the structural guard in
the third row was added in response to the second.

| Finding | Fix | Covered by |
|---|---|---|
| Every non-base damage event wrote a record, so a unit that took damage and **survived** answered with its pre-damage values, and at the next action boundary its still-current identity was tombstoned and every later read **threw** | `addLastKnownInformationToEvent` (legacy struct only) is split from `addDepartureRecordToEvent` (also records); only departures record. The split is temporary (register §D.1) | "When a card takes damage it survives"; mutation-verified |
| Synthetic defeat events built by `UseWhenDefeatedSystem` never enter a window, so no pre-resolution hook ran and `event.cardRef` was `undefined` — HK-47 used through Chimaera crashed | `addLastKnownInformationNow` binds the reference synchronously | the Chimaera specs (three fail without it); mutation-verified |
| The legacy struct and the reference could be set separately | `GameEvent.setLastKnownInformation` is the only mutator, and both fields are read-only | structural: a fourth capture path cannot set one without the other |
| Staged records were global, so a nested window's cleanup could erase its parent's | `EventWindow` tracks its own event ids and `dropPending(eventIds)` drops only those | **none** — fixed on inspection, because no printed card combines a pre-enter ability with a simultaneous departure (phase 2, item 5) |
| Records written by the last action of a phase survived into the next phase's start window | `Phase.startPhase` also flushes | partial: register §D.2 |

Two follow-on observations. First, a departure-without-record assertion at the leave-play branch of
`InPlayCard.initializeForCurrentZone` is the natural enforcement mechanism, but it fails 27 specs today.
All 27 move cards through test-harness helpers rather than the engine (register §G.1), so enabling it
needs the harness to declare those moves, and `LkiRegistry.hasRecordFor` is left as the hook. Second, the
review also showed that event-relative reads through the live-`Card` overload name the
wrong identity once the card has moved, which is why Helgait and Targeted for Removal read
`event.cardRef` (register §B.2).

### Phase 2 — event plumbing

**Engine only, and invisible to any card that has not opted in.** Phase 4 needs every card event to
carry a correct reference to its subject, and needs the record lifetime to be right. Neither changes
what a card that has not opted in sees. D-40 widens it into step C4 of §7's ["Card code holds no
`Card`"](#card-code-holds-no-card-d-40): every card field of an event, and the cards contexts, attacks and
watcher entries hold, are written through one engine function, `exposeCard`, which returns the card until
D-40's flip. The earlier scope — an automatic identity check on the targeting path, plus the §B.1 card
fixes — was dropped; see D-34 and SC-18. Runs **after** phase 3.

1. **A reference for every card field of an event.** Only seven call sites bind `event.cardRef` today:
   five through `addDepartureRecordToEvent`, one through `addLastKnownInformationToEvent` (in
   `DamageSystem`) and one through `addLastKnownInformationNow` (synthetic events). There are also 25
   direct `new GameEvent(...)` sites in 19 files, plus every system-built event. Binding per site would be
   the "remember to do it" pattern, so bind where each card field is assigned instead: an accessor on
   `GameEvent` for `card` and for each other card field D-40 lists (`cards`, `parentCard`, `upgradeCard`,
   `attachTarget`, the attack's cards, the damage and defeat sources, …), writing through `exposeCard`.
   Most of those fields are assigned after construction, by systems and in handlers, so only an accessor
   reaches every writer. A spike confirms it, because it changes how `card` is copied. Until D-40's flip
   the `card` accessor also binds `cardRef` to the card's interned reference. Add an `EventWindow`
   assertion that any event with a card subject has a `cardRef`, and let `setLastKnownInformation` stop
   binding it. D-40's check after each handler, that no card field holds a `Card`, is on only in C7's
   branch and from C8.
2. **Enter-play rebind.** `PlayUnitAction` opens one window holding `[PutIntoPlay, OnCardPlayed]`, both
   created while the card is in hand, and `PutIntoPlay`'s handler moves it into the arena — so its
   identity changes mid-window. A reference bound at creation is stale by the time anything reads it,
   which is exactly what crashed Ravager when it read `event.cardRef`. Events whose subject can enter
   play are re-bound once the window's events have resolved and before its triggers do. A log-only audit
   at window end lists which event types need it. The rebind covers every field that names an arriving
   card, not only `card`. The step also records each arrival, a move into a hidden zone included, on the
   event that made it; a context's cards and a creation event's `generatedTokens` follow their own
   ability's or event's moves through those records (D-40).
3. **The §B.2 reads.** Ravager, CalculatedLethality and Asajj read `event.cardRef`, so no migrated card
   uses the live-`Card` overload.
4. **Complete the flush boundary.** Phase 1 flushes between actions and at every phase start. Two
   windows remain uncovered: records from the last action survive through `OnPhaseEnded`, and records
   created during regroup persist for the rest of regroup. Add flush points where no trigger can still
   be pending — the end of the action phase, and after the phase-start and phase-end windows — each
   with a spec: a Grogu claim-attack defeat, and a defeat at regroup start.
5. **Lifecycle specs** for the paths nothing exercises today: a sub-window that passes its events to
   its parent (#2945) and recursive contingent events (#3006). The window-scoped `pending` fix has no
   dedicated spec, because no printed card combines a pre-enter ability with a simultaneous departure.
6. **The other writers (D-40).** `context.source`, in the constructor and in
   `TriggeredAbility.createContext`, which takes the event's reference when the event names the ability's
   own card; targets at selection; prompt selections; paid costs; the attacker at declaration and when it
   is replaced; and watcher entries, which store (id, identity) pairs. A context's card fields, and an
   event's `generatedTokens`, follow a move their own ability or event makes. Until D-40's flip each
   binding is the card itself, so nothing changes.

**Dropped:** the automatic identity check (D-34), deleting `Attack`'s guard (nothing replaces it), and
the §B.1 card fixes. One of those turned out to be a real bug — Maul, Master of the Shadow Collective —
and is tracked in register §B.1 rather than here.

**Not in this phase:** real identity counters for event cards, bases and Force/Credit tokens.
`Card.identityId` reports a constant for the first two, so until D-8's counters (D-40's open question 11)
a reference is only identity-safe for units, upgrades and leader units.

**Done when** the normal and undo suites are unchanged, the departure audit (register §G.1) reports no
spec beyond the 27 test-harness moves it already knows about, and a window-end audit finds no event whose
reference is stale when its triggers resolve, and every writer named in items 1 and 6 goes through
`exposeCard`, which D-40's audit (§7, C7) tests with the event and context checks on.

### Phase 3 — the mechanical sweep

**Zero functional change.** One noisy PR converting every card implementation to read card properties
through the getter. `event.card.cost` becomes `cardStates.getLastKnownProperties(event.card).cost`, and
for a card that has not opted in the getter is live-only (D-35), which reads the card as it is now —
today's behavior. Runs **before phase 2** (see the introduction to §7).

Events, contexts and the other channels still carry live `Card`s throughout this phase, and the getter
accepts one transitionally. Selector candidates become current views at the switch (D-38), and
`event.card` becomes a reference at D-40's flip (D-28; §7, ["Card code holds no
`Card`"](#card-code-holds-no-card-d-40)); neither is part of the sweep.

Phase 3 has four steps. 3.0 is done, and 3.1 is built on the branch. It has to land before the codemod
can be written.

#### 3.0 — The opt-in flag ✅

Delivered in [#3030](https://github.com/SWU-Karabast/forceteki/pull/3030)
([`19421b9f3`](https://github.com/SWU-Karabast/forceteki/commit/19421b9f3fb6f8dc6250ea814d63fb57c5367b84)),
with the plan update that moved this phase ahead of phase 2:
`Card.usesLkiRegistry`, `ICardStateInternal.forCard`, `LiveOnlyCardStateGetter`, and the nine setup call
sites routed through `forCard`. The six migrated cards that read through `getLastKnownProperties` set
the flag; Mon Mothma only calls `getIdentity`, which works for every card, so it does not.
[LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts) has five specs: which getter a card
receives, that a copied ability gets the getter of the card whose code it is, and that a card that has
not opted in reads live state where the registry-backed getter refuses (a flushed record, a stale
identity). Each is mutation-verified — ignoring the flag in either direction, making the live-only
getter enforce records, and keying a clone off the receiving card each fail the specs written for them.

#### 3.1 — Widen the properties surface

> **Built on 2026-11-16** on `ammayberry1/lki-refactor-3`, not merged. Every item under **What step 3.1
> builds** below is built, apart from the choice in item 6, which is open (D-38): the spike there
> recommends one mechanism, and a maintainer confirms it before step 3.2. Each item ends with a note on
> what was built and which spec pins it. The rest of this section is the plan as written on 2026-11-05.

**A prerequisite that was missing from the plan, decided on 2026-11-05 (D-36), together with the defaults
of D-37 to D-39.** What to build is at the end of this step. The sweep rewrites `card.x`
as `getLastKnownProperties(card).x`. That only works if `x` exists on the properties object: on the live
variant for the sweep itself, and on the recorded variant before any card that reads it can opt in.
Phase 1 built what the seven migrated cards needed, which is 19 members.
The phase-0 survey (§3.20) found 76 distinct members read on card receivers. Of the 26 members that
survey lists, these 16 are missing from the properties object or exist only under another name:

| Member on `Card` | Reads | State on the properties object |
|---|---:|---|
| `isUnit()` | 338 | exists, but as `isUnitCard()` — a different name |
| `parentCard` | 121 | missing. Card-valued, so it must come back as a `CardRef` (D-24) |
| `isUpgrade()` | 50 | missing |
| `hasSomeAspect()` | 46 | missing |
| `activeAttack` | 37 | missing. In play only, and an engine object: decide what a record holds. *Decided 2026-12-12 (D-40):* presence, on the current view only, returning the live `Attack`, which has no last-known information; the cards it holds become references ([§7](#card-code-holds-no-card-d-40)). |
| `isNonLeaderUnit()` | 37 | missing |
| `unique` | 35 | missing |
| `remainingHp` | 34 | missing. Derived from `hp` and `damage` |
| `isUpgraded()` | 29 | missing |
| `isAttacking()` | 23 | missing. In play only |
| `parentUnit` | 21 | missing. Card-valued |
| `zone` | 19 | missing. `zoneName` exists, but `zone` is the zone object |
| `hasCost()` | 19 | missing |
| `isBase()` | 17 | missing |
| `isDefending()` | 14 | missing. In play only |
| `canBeExhausted()` | 14 | missing |

The interface also has only two shapes, "card" and "unit". Upgrades, bases, leaders, events and tokens
have none of their own, and `isInPlay()` exists only on units although cards call it on upgrades and on
`context.source` of any type (register §A).

Type guards cannot be left out on the grounds that they carry no timeline-dependent information.
`LeaderUnitCard.isUnit()` returns `this._deployed && !this.isAttached()`, so a defeated leader unit stops
being a unit the moment it leaves play, and `type` changes when a unit becomes an upgrade. That is why
cards read `event.lastKnownInformation.type` today.

**The questions D-36 answered.** The recommendations below were the starting point. D-36's row has the
answers, which differ in two places: the recorded side records every characteristic rather than one
field at a time, and question 4 is settled.

1. **Coverage.** Every non-machinery member, or only those the sweep rewrites? *Recommend every member
   in §3.20's categories except engine machinery.* A card left with direct reads cannot be switched
   over by the flag alone, because those reads still return live state, and finding them is the manual
   work the sweep exists to avoid.
2. **The recorded side.** The interface and the live variants have to be complete for the sweep. The
   recorded variants must satisfy the same interface, but only a card that has opted in reaches them.
   *Recommend implementing the new members on `Recorded*` as "not recorded" failures (D-14), and adding
   each record field when a phase-4 migration first needs it, with its spec.* The sweep then stays
   behavior-neutral and does not widen what is recorded or copied at every departure.
3. **Names.** Match `Card` (`isUnit`, `isUpgrade`, `isNonLeaderUnit`, `isBase`), so that most rewrites
   are a receiver swap, or keep `isUnitCard` and `asUnitCard`. *Recommend matching `Card`.* Only five
   migrated cards and the docs use the other names today, and the rename gets more expensive once ~800
   cards are swept.
4. **How it is built.** D-10 said to derive the data surface from the card interfaces with mapped
   types, but phase 1 hand-wrote it. Hand-writing the rest is repetitive and explicit. Deriving it
   risks exposing the mutators and engine machinery that D-28 keeps out of reach. *No recommendation;
   spike both on three members before choosing.*
5. **Kinds.** Which members each kind exposes, and what `isInPlay()` means for upgrades and bases.
   Upgrades also need `parentCard` and `parentCardController` recorded, which phase 4 requires (below).

**What step 3.1 builds.** Each item gets a spec that fails without it, mutation-checked:

1. **The surface (D-36).** Every member card code reads, apart from engine machinery, under `Card`'s
   names: the 16 above first, then the rest of §3.20's list. Card, unit and upgrade kinds first.

   *Built.* [CardPropertiesInterfaces.ts](../server/game/core/lki/CardPropertiesInterfaces.ts) has all
   16, and the rest of §3.20's list, with `getPower()` and `getHp()` as `power` and `hp`. The kinds are
   card, unit (with D-27's in-play split), upgrade and base, plus the two capabilities that
   `canBeExhausted()` and `canBeDamaged()` narrow to, as they do on `Card` (since 2026-12-11 the views'
   ask about the view's moment, not only the kind; under "Add the narrowing"). Card-valued members
   (`upgrades`, `capturedUnits`, `parentCard`, `parentUnit`) return `CardRef`s, and keywords are plain
   `{ name, value }` data. Left off: engine machinery, and §3.20's identity members (`inPlayId`,
   `mostRecentInPlayId`, `uuid`, 17 reads). Comparing two `ref`s compares identities (D-11), and the
   codemod decides how those reads map (step 3.2).
   [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts) reads a unit, an upgrade, a
   base and a leader through them.
2. **The recorded side (D-36, D-13).** Record every characteristic the interface exposes. Today's record
   lacks `unique`, `owner`, aspects, keywords and the type checks, and for upgrades `parentCard`,
   `parentUnit` and `parentCardController`. Register §G.2 lists what card code reads on departed cards.

   *Built.* [CardRecord.ts](../server/game/core/lki/CardRecord.ts) builds the record: every
   characteristic, the 19 kind checks, and the numeric keyword totals. A unit's in-play stats are
   recorded only if it was in play, and an upgrade's parent only if it was attached, so reading one that
   was not recorded throws and names the zone the card left from. Specs: a defeated Helgait with Academy
   Training answers 8 power and its upgrade's reference, and the defeated Academy Training answers
   Helgait as its parent and player 1 as the parent's controller.
3. **Presence reads the present (D-37).** On the recorded variants, `isInPlay()`, `zoneName`, `zone`,
   `isAttached()`, `isAttacking()`, `isDefending()` and `activeAttack` read the live card, which a
   recorded view can reach through its reference. Add `arena`.

   *Built*, together with `isResource()`, which is presence too. `arena` is the arena the card is in, or
   was in when it left play, and `null` for every other zone. The recorded Helgait above answers
   `'groundArena'` for `arena` and `'discard'` for `zoneName`.

   *Revised 2026-11-18:* presence left the recorded views altogether. It is only on the current view,
   which `getCurrentProperties` returns, and the last-known view holds characteristics only, so each
   view answers about one moment (D-37). The recorded Helgait still answers `'groundArena'` for `arena`;
   `'discard'` is now its current view's `zoneName`.
4. **The renames (D-36, D-37).** The in-play guard `isInPlay()` / `asInPlay()` becomes
   `hasInPlayStats()` / `asInPlayStats()`, and `isUnitCard()` / `asUnitCard()` become `isUnit()` /
   `asUnit()`. Five migrated cards and the two LKI specs use the old names. One use is newer than the
   decision: #3167 added `defeated.isInPlay()` to HK-47's trigger condition, meaning "was the defeated
   card in play when it was defeated?", so it is a guard and becomes `hasInPlayStats()` with the rest.
   Asajj Ventress and Ravager read `zoneName` for "the same arena", so they move to `arena`.

   *Built.* All six migrated cards that read properties are updated: the renames, `arena` for Asajj
   Ventress and Ravager, and `hasInPlayStats()` for HK-47.

   *Revised 2026-11-18:* the guard is `wasInPlay()` / `asWasInPlay()` on the last-known view and
   `isInPlay()` / `asInPlay()` on the current view. "Stats" did not say which moment the guard asks
   about, and the tense does. *Revised 2026-11-19:* `asWasInPlay()` became `asInPlay()`, the same as the
   current view's.
5. **No tombstones (D-39).** `LkiRegistry` stops keeping them, and `getProperties` reads a current
   identity live when it has no record. The orphan throw stays. Three specs assert the tombstone's message.
   Two read a card that is still the same identity in the discard pile, so they change to assert the
   present: the flushed-record spec in [LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts) and
   the record-lifecycle spec in [LastKnownInformation.spec.ts](../test/scenarios/lki/LastKnownInformation.spec.ts).
   The third, the visible → hidden spec, reads an identity that has since changed, so it changes to
   assert the orphan throw.

   *Built*, and the three specs changed as planned. Three other specs had used a tombstone as evidence
   that a record was written: the visible → hidden spec, the Chewbacca spec and the damage spec. They
   now look for the record at the flush instead (`probeRecordAtFlush` in
   [LastKnownInformation.spec.ts](../test/scenarios/lki/LastKnownInformation.spec.ts)).
6. **A selector's candidate (D-38).** Spike two mechanisms on three cards before choosing. Either the
   engine passes the callback a present-state properties object, which keeps a second getter out of card
   code, or the getter offers a present-state read for the codemod to use on candidates, which leaves
   selector signatures alone.

   *Built:* the present-state read, `getCurrentProperties(refOrCard)` on both getters, which ignores
   records. Either mechanism needs it. Since D-37's revision (2026-11-18) the present-state read returns
   the current view, which is also where presence lives, so it stays in the getter card code receives
   whichever mechanism is chosen. *Decided 2026-12-03:* the codemod writes the read into each selector
   callback, and a lint rule requires it. *Revised 2026-12-10:* a selector callback reads its candidate
   directly, and the rule is gone. *Decided later on 2026-12-10:* the engine passes the callback the
   candidate's current view, named `…Current` (see "The decision" below).
7. **The record-key collision** in register §B, because under these rules the record becomes the
   common answer.

   *Built.* An identity keeps the first record it gets within an action. The spec: Moff Gideon returns
   a Death Star Stormtrooper from the discard pile to hand in the same action that defeated it, which
   records it a second time, and HK-47's trigger still damages the base of the player who controlled it
   in play.

**The D-38 spike (2026-11-16, reverted).** One card from each shape of selector callback was rewritten
both ways and compiled: Rogue Squadron Skirmisher (`card.isUnit() && card.cost <= 2`, which only reads
the candidate), Gar Saxon, Viceroy of Mandalore (whether the candidate is among the defeated unit's
recorded upgrades) and Spark of Hope (passes the candidate to a watcher).

The shapes, re-counted on 2026-11-18 because the spike's figures did not add up (540 + 221 + 31 is not
775). Card code has eight kinds of selector callback: `cardCondition` (610), `matchTarget` (112),
`attackerCondition` (40), `multiSelectCardCondition` (16), `attachTargetCondition` (15),
`targetCondition` (14), `shouldCardHaveDamageModification` (9) and `multiSelectCondition` (6), 822 in
all. 751 fit on one line. Of those, 490 only read the candidate, 231 compare it with other cards by
identity, 30 pass it to a function (4 do both) and 4 ignore it. 142 read a member that under (a) needs
narrowing or a new name: an in-play stat, a card-valued member, or a renamed accessor such as
`getPower()`. Card code also filters zones itself, through the `condition` of helpers such as
`getArenaUnits` and `hasSomeArenaUnit` (67 on one line), which no option for selectors covers.

- **(b) `getCurrentProperties` in card code** compiles today and changes nothing else. But each candidate
  read needs the call, so each author has to know to make it and pick between two getters, the choice
  D-37 removes everywhere else. A forgotten call compiles and goes wrong only when the candidate left
  play during the action, which few specs set up. A guard on the properties object does not narrow the
  `Card` it came from: Spark of Hope had to repeat `card.isUnit()` on the card before passing it to the
  watcher. And a candidate's in-play stats need the in-play guard first (`isInPlay()` on the current view).
- **(a) The engine passes a present-state properties object.** Card code has no choice to make. Changing
  the callback's parameter type also makes the compiler list every site that needs work: an identity
  comparison has to compare `ref`s (Gar Saxon), and a helper or watcher that takes a `Card` needs a
  version that takes a reference (Spark of Hope does not compile: TS2345). The 142 that read in-play
  stats or renamed members need narrowing or renaming too. So (a) changes the selector signatures of all
  eight kinds and has to ship with the codemod. Candidate properties objects must be built for each
  evaluation, never cached: a pilot attaching or a leader deploying changes the kind.

  *Revised 2026-11-18:* the candidate is a current view, the type `getCurrentProperties` returns. This
  section once said `getCurrentProperties` should leave the getter card code receives, so that (b)'s
  choice could not come back. Since D-37's revision it is the only place presence can be asked, so it
  stays. What (a) still removes is the choice for a candidate: the callback is handed the current view.
- **(c) A bind-time rule**, proposed by the review on 2026-11-17 (below), which would make the question
  unnecessary.

*Recommendation of 2026-11-16: (a)*, because it keeps the choice out of card code, as D-37 does for every
other read. The review agrees that (a) beats (b), mainly because of the compiler's list. Whether (c)
replaces both is open; see the review and the measurement below.

**Done when** the normal and undo suites pass and every item above has its spec. The audit must also
agree: extend it to ask the built getter the same question at each site it reports, and check that
the getter's answer is the one register §G.2 says the rules give.

*Met on 2026-11-16:*

- `npm test`: 10,346 specs, 0 failures. `npm run test-undo`: 9,246 specs, 0 failures. `tsc`, `eslint`,
  `validate-cards`, `validate-specs` and `capture-states --check` pass.
- Each item's spec fails under a mutation of its line: last record wins (the collision spec), `zoneName`
  read from the record, `getCurrentProperties` consulting records, the upgrade's parent not recorded,
  `arena` read live, tombstones restored, no record for a visible → hidden move, a record written at
  creation (the Chewbacca spec), and a record for damage.
- The audit's getter check (register §G.2, section H of its report) asks the built getter the question
  at each site: 238 sites checked across 9,435 specs, and none disagrees with D-37 to D-39. Under a
  mutation of the getter, 11 do. The check compares the getter with the design, not with the rules: it
  cannot flag a site where D-37 itself gives the wrong answer (the review's F1 to F3, below).

**The review (2026-11-17).** An independent review of the branch, made before deciding D-38, ran probe
specs against the built code. What it found, and what became of it:

- **Fixed on the branch (2026-11-18), each with a spec that fails without its fix:**
  - On a recorded view of a unit that left play, `isAttacking()`, `isDefending()` and `activeAttack`
    threw, because `Card`'s attack state only exists in an arena or the base zone. They now answer "no".
    *Since the split below, recorded views have no presence members, so this no longer arises.*
  - Presence read through a reference to a card that has since become a new copy described the new copy,
    so a defeated and replayed unit answered `isInPlay()` true. The copy a recorded view describes now
    answers as being nowhere (SWU 8.5.4); `zoneName` still says where the physical card is. *Since the
    split below, the current view applies this rule, for the registry-backed getter.*
  - A live view asked through such a reference was labelled with that reference; it now names the
    identity the card has.
  - Records held a `Set` and a `Map`, which `Object.freeze` does not freeze; they are frozen arrays and a
    frozen object now, and the view hands out a copy of the traits (D-17). The record only swallows the
    zone gate's own failure. Reading `parentUnit` from a Fortify upgrade's record now says the parent was
    a base.
  - Tests: one spec pins every recorded characteristic, including a keyword another card gave and the
    record of the Shield token that left play with the unit, and one pins owner and controller where
    they differ. A pilot and a leader unit each have a spec. The flush probe also checks that a flush
    happened, so its specs cannot pass without looking.
    An assertion that pinned `isInPlay()` false for a leader, an engine convention the rules disagree
    with (SWU 4.9.1), is gone.
  - Documentation: `cost` is `null` only for bases and leaders that never deploy as a unit; `isInPlay()`
    answers as `Card.isInPlay()` does; a recorded view's `capturedUnits` name identities a rescue replaces;
    a fourth known difference for the codemod (`subtitle`); the corrected spike figures above.
- **Open: three cases where the default gives the wrong answer** (register §B.3). Each has a pending spec
  that asserts the right answer and fails today. All three are reads of a card in the zone it went to,
  in the action it left play, outside a selector, which D-38 does not reach:
  - **F1.** A defeated leader unit's leader side enters play as a new copy (SWU 3.4.5, 8.7), but the
    engine keeps the identity, so for the rest of that action a read of the leader is answered from the
    unit's record: ready, a unit. Grogu, Charming Companion's leader side, which checks that it is
    ready, would offer to deploy again once Grogu opts in.
  - **F2.** Card code that filters a zone itself reads a card that just went there from its record: a
    defeated pilot is not a unit, and a stolen unit in its owner's discard pile is its thief's.
  - **F3.** "First record wins" is right for the departure's triggers, but a reference bound to a later
    move of the same identity, such as Moff Gideon returning the unit to hand, reads the departure's
    record instead of its own.
- **Proposed: option (c), a bind-time rule.** A record answers only a reference bound before the record
  was written; anything bound later, or not bound at all, reads the present. A "When Defeated" ability's
  context is created when its trigger is emitted, which is before the event window commits its records
  (`EventWindow.resolveEvents`), so its source reads the record. A leader-side ability's context, created
  after the defeat, reads the present (F1); a card taken from a zone, or a selector's candidate, is not
  bound and reads the present (F2, and D-38 without a mechanism); a move event's own reference reads the
  first record written after it was bound, which is its own (F3). It needs contexts and events to carry
  bound references, which is phase 2 and 4 work, and its own trap: a context created after a departure,
  such as a then step's, would read the present unless it inherits its parent's binding.

**Option (c), measured (2026-11-18).** The audit now answers each read under (c) as well (register §G.2,
section I of its report). Across the 9,443 game specs it checked 127 sites that read a characteristic
outside a selector, the only reads where (c) and the built getter can differ. They differ at 26 sites in
17 card files: the same 26 whether a then step inherits its parent's bindings or not, and none of them
a case (c) is meant to fix.

- **19 would throw.** Each reads through a reference bound before its card changed identity without a
  record. 16 were bound before the card entered play, most of them `onCardPlayed` triggers whose
  `event.card` was bound while the card was still in a hand or a discard pile; 3 follow a card into the
  resource zone, which writes no record (register §B). (c) cannot run until references to a card
  entering play are bound after it enters play (SC-14, phase 2), and every identity change that matters
  writes a record.
- **3 lose a defeated Clone's copied name**, which the Annihilator ruling keeps: Grand Admiral Thrawn,
  How Unfortunate (twice) and Shadow Caster, Just Business, whose events are created after the defeat.
- **3 read a card returned to hand as it was in play**, through the reference bound before it left:
  Baylan Skoll, Enigmatic Master (twice) and A New Adventure. They would let the wrong player play the
  card; register §G.2 found the present right there.
- **1 differs without effect** (Boba Fett, Daimyo).

F1 to F3 never happen in the suite, which is why the audit did not see them. So (c) would change 26
answers in the suite and improve none. Its gains are the three latent findings, and each has a narrower
fix:

- **F1:** give a defeated leader's leader side a new identity, as SWU 8.7 says, after checking what
  keys on identity (watchers that compare `mostRecentInPlayId`, `AbilityLimit`). The unit side's "When
  Defeated" then reads its own record through the event's reference. Narrower still: the codemod reads
  `context.source` as the present inside `setupLeaderSideAbilities`.
- **F2:** extend D-38's present read to cards that card code takes from a zone itself: zone helpers'
  `condition` callbacks and filters over a zone's cards. This belongs in the codemod.
- **F3:** give each event its own record before a card that reads a move event's `card`, a reference from
  D-40's flip, opts in (register §B.3). Until then the pending spec marks it.

*Recommendation, 2026-11-18: keep D-37's default, choose (a) for D-38 with the F2 extension, and fix F1
and F3 as above.* A maintainer decides.

**The decision (2026-12-03): (b), enforced by a lint rule; reverted 2026-12-10.** The candidate stayed a
`Card`, each selector callback read it with `cardStates.getCurrentProperties(card)`, the codemod wrote
those calls, and a lint rule (`forceteki/lki-read-candidates-now`) required them. Review pushed back on
where (b) led, the candidate becoming a reference (R8), and the maintainer set both aside.

**Revised 2026-12-10: the candidate is read directly**, the naive form of (a), from which review looks
for a clearer one:

- **A selector callback reads its candidate as card code did before the sweep:**
  `cardCondition: (card) => card.isUnit() && card.cost <= 2`. So does card code's own zone filter (F2).
  *Interim since 2026-12-12 (D-40): the present switch hands those cards over as current views.*
  The codemod leaves those reads alone, and the lint rule is removed.
- **Today the candidate is the live `Card`**, which answers about the present, so D-38 holds without a
  getter call. Selector signatures do not change, so identity comparisons such as
  `card !== context.source` (231 one-line callbacks) and calls that pass the candidate on (30) keep
  working as they are.
- **The direction under review is (a): the engine hands the callback a current view**, so that this
  code stays as written. Open: how a card author tells a candidate, read directly, from the other cards
  in the same code, read through the getter (a naming convention at the least); and what identity
  comparisons and calls that pass the candidate on become, since a view never equals a card.
- **Every other read in a selector callback keeps D-37's default.** `context.source`, and a card reached
  through the candidate (`card.parentCard`), go through `getLastKnownProperties`.
- **What counts as a candidate is unchanged**, and the codemod still needs it, to leave those reads
  alone: the first parameter of the nine kinds of selector callback (`cardCondition`, `matchTarget`,
  `attackerCondition`, `multiSelectCardCondition`, `attachTargetCondition`, `targetCondition`,
  `shouldCardHaveDamageModification`, `multiSelectCondition`, and `match`, a cost adjuster's and an
  effect's that makes units enter play ready; `match` was missing until the review of the first sweep,
  2026-12-07), the cards a multi-select has selected, card code's own zone filters (F2: callbacks over
  a zone's `cards`, a player's `hand`, `discard`, `resources` or `deck`, or `getArenaUnits()`, and the
  zone helpers' `condition`), and a parameter of the card's own method when every call passes it a
  candidate, as a selector that calls `this.isValidTarget(card)` does.

**Decided later on 2026-12-10: the candidate is the card's current view, named `…Current` (design B).**
This settles the direction above:

- **The engine hands every selector callback the candidate's current view**: `viewOf(card)`, the view
  `getCurrentProperties(card)` returns, made at the 27 places the engine hands a selector its candidate;
  the engine's own selector callbacks (about 16) are rewritten to match. The parameter is named for its
  card and `Current` (`cardCurrent`, `unitCurrent`), so a reader can tell the candidate from the other
  cards in the same code, which are read through the getter. A lint rule requires the name
  (`forceteki/lki-candidate-name`). It was first named with `current` in front (`currentCard`), and
  became `cardCurrent` on 2026-12-11, so that the name of a view, a candidate or a local, starts with its
  card and ends with its moment, as the codemod's last-known locals do (`cardLki`, `sourceCardLki`).
- **Compared by copy.** A view is not the card, so `===` against a card is never true. Every view, and
  the current view of a reference, has `is(other)` and `isOneOf(others)`, which take a card, a reference
  or another view and compare the copies they name. A lint rule flags `===`, `!==`, `includes`, `indexOf`
  and `has` on a `…Current` name (`forceteki/no-lki-view-identity`). *Added 2026-12-11 (the review of
  this PR):* and on a `…Lki` name, as a last-known view is no more the card than a current one. "Another
  unit" (`card !== context.source`) becomes a property of the selector, `excludeSelf: true`, checked before
  `cardCondition`. It was first written as `otherThan: (context) => context.source` and became the flag
  on 2026-12-11, since it is the only exclusion common enough for a property: a census that day found 89
  comparisons of a selector's candidate with the ability's own card, and 26, in 21 cards, with another
  card, most often one chosen earlier in the same ability. Those stay in `cardCondition` as
  `!cardCurrent.is(…)`, which also covers the abilities that leave out several cards (Attack Pattern
  Delta, Unlimited Power). *Added 2026-12-11:* a lint rule, `forceteki/prefer-exclude-self`, on in the
  swept sets, flags the comparison with the ability's own card in a `cardCondition` whose props take
  `excludeSelf` (as `card !== context.source` before the switch, `!cardCurrent.is(context.source)`
  after it), wherever it stands among the conditions joined by `&&`, and its fix moves it to the flag. The
  switch moves only one that is the whole condition or comes first. The resolver checks the flag first,
  so either move stops, for the ability's own card, what ran before the comparison: the resolver's checks
  of a dependent cost or target, and with the rule the conditions written before it. That can only remove
  a failure, or a side effect of those checks such as a random draw. It changed 23 selectors in SOR and
  SHD, and finds 80 in the other sets (counted 2026-12-11).
  Which props take the flag is told by where they are written, since typed linting is off: tried on every
  set, the fix compiled everywhere. *Added later on 2026-12-11:* constant abilities and attacks take the
  flag too, checked before `matchTarget` (folded into the effect's match, in `ConstantAbility`) and
  `attackerCondition` (in `InitiateAttackSystem`), and the rule and the switch move those comparisons as
  well. That changed 8 `matchTarget`s and one `attackerCondition` (Leia Organa, Alliance General) in SOR
  and SHD, and the Support keyword's own; the other sets have 37 and 6 more, each compiling and passing its
  card's specs in normal and undo mode with the fix applied (tried 2026-12-11, not kept). A zone helper's
  `otherThan: card` stays, since it leaves out any card, not only the ability's own. *Added 2026-12-12:*
  the flag was renamed from `excludeSource` to `excludeSelf`, and its rule from
  `forceteki/prefer-exclude-source` to `forceteki/prefer-exclude-self`.
- **Handed on as a reference.** The candidate handed to an engine query is `cardCurrent.ref`, and
  `card, card.inPlayId` becomes `card.ref`. The state watchers' queries (`wasDefeatedThisPhase`,
  `wasHealedThisPhase`, `cardDidAttack`, `unitHasDealtDamage`, `wasUnitDamagedThisPhase`) and
  `canAttach` take a reference as well as a card. The reference has to name the card's current copy,
  because the watchers key by card and in-play id until the step after D-40's flip
  ([§7](#card-code-holds-no-card-d-40), C9) keys them by identity; one to an earlier copy fails.
  `canAttach` resolves the reference and calls `canAttachTo(card, …)`, which an upgrade with its own
  attachment condition overrides.
- **Related cards are references.** `parentCard` and `upgrades` on the view are references, read through
  the getter, and the view answers the common questions itself: `parentCardController`,
  `isAttachedTo(cardOrRef)`, `isAttachedToBase()`, `hasUpgrade(cardOrRef)` and
  `hasUpgradeWithTrait(trait)`. Rose Tico becomes
  `cardCondition: (cardCurrent, context) => cardCurrent.isShield() && cardCurrent.parentCardController === context.player`,
  and Boss Nass adds `&& cardStates.getLastKnownProperties(cardCurrent.parentCard).hasSomeTrait(Trait.Gungan)`.
- **Abilities are questions on the current view**, for the ability lists card code reads today:
  `hasWhenDefeatedAbility()`, `hasWhenPlayedAbility()` and `hasAnyAbility()`. One edge for the codemod:
  under `LoseWhenDefeatedAbilities`, a combined When Played/When Defeated ability still counts in
  `getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` but not in
  `hasWhenDefeatedAbility()`, so the codemod reports that rewrite instead of making it quietly (Krennic
  is the case to check).
- **Narrowed by the selector's filters.** The kind checks narrow both views: `isNonLeaderUnit()` and
  `isTokenUnit()` to the unit view, `isLeaderUnit()` to the unit in play (a leader unit is always in
  play), `isShield()` and the other token-upgrade checks to the upgrade view, `isEvent()` to a card with
  a cost. The candidate's type, `Candidate<TType, TZone>` in `TargetInterfaces.ts`, is inferred from the
  filters the selector writes (`cardTypeFilter` and `zoneFilter`, or a constant ability's
  `targetCardTypeFilter` and `targetZoneFilter`) through the registrar methods, `selectCard` and the
  select costs. A probe confirmed the inference with TypeScript 5.5: the filters' enum literals survive
  without `const` type parameters, and a nested `then` keeps its own defaults rather than the outer
  ability's. `Candidate` is `Card` until the switch maps it to the view, the in-play view
  (`ICurrentInPlayCardProperties`, a type the engine vouches for) where the filters allow only cards in
  play. Two cases stay wide: a named resolver (`targetResolvers`), and a constant ability whose
  `sourceZoneFilter` is `Any` and that has no `targetZoneFilter`, whose target zone widens at runtime
  (Ewok Archers). For the second, an overload of `addConstantAbility` types the candidate for any zone
  (since 2026-12-11; before, the type parameter's default typed it for the arenas, as the runtime does
  not). The `SwitchSelectorCandidate` fixture pins it. Where the filters allow a card out of play, an in-play
  read gets `isInPlay()` first; the codemod reports those rather than guess. The selector callbacks
  declared outside the card target resolvers and constant abilities (the systems' and the cost
  adjusters' `cardCondition`, `match`, `attackerCondition`, `attachTargetCondition`, `targetCondition`,
  the prompts' `multiSelectCondition`, `shouldCardHaveDamageModification`) still take `Card`, and are
  typed with the switch; until then the switch's type-check lists errors in them apart.

**The order.** The sweep of SOR and SHD ([#3247](https://github.com/SWU-Karabast/forceteki/pull/3247))
carries what touches few files: the view members, `excludeSelf` and the three cards that compared a target
resolver's candidate with `context.source`, the references the watcher queries and `canAttach` accept,
the `Candidate` typing, the codemod's `--switch` mode with its fixtures (its output not applied), the two
lint rules (off), specs, and a CI check that the sets already swept stay swept. One PR then makes the
noisy change across every set at once, about 775 files: the engine hands over views, the codemod's
switch mode runs over every card, the lint rules go on, and the documents follow, along with a separate
`matchTarget` type for effects on players and return types for the props builders. The sweeps resume
after it, two sets at a time, on candidates that are already views. That order also covers a gap in the
sweep: it does not recognise a candidate behind a cast, and would send `(card as IUnitCard).getPower()`
(Sando Aqua Monster, HMW) through the last-known getter, but the switch drops the cast first. Measured on
2026-12-10, `--switch --check` over every set changes 718 files and lists 32 places for a hand fix. Left
out on the way: a `resolver()` wrapper around each selector, interning views, and `hasAdvantage()`.
*Added 2026-12-12:* the switch makes the sweep's notes on a card-valued member compared with a candidate
stale, with the notes on the checks kept only to narrow the card for it (Shield and Boba Fett's Armor:
`card === context.source.parentCard` becomes `cardCurrent.is(context.source.parentCard)`, and `is()` takes a
reference). It also leaves Moff Gideon's note quoting the candidate by its old name
(`card.activeAttack?.getSingleTarget().isUnit()`), which the sweep then no longer finds, so it writes a
second one. The codemod only adds notes, so the switch PR removes the stale ones, renames the candidate in
Moff Gideon's quote, and teaches the sweep that an argument of a view's `is()`, `isOneOf()`,
`isAttachedTo()` or `hasUpgrade()` goes through the view, as a reference.

Why it matters only in a few zones: a card gets a new identity when it enters play or moves into a hand,
a deck or the resource zone, so a candidate with a record from the current action can only be in a
discard pile, a capture zone, or the base zone (a leader whose unit or pilot side was defeated). A scan of
all 822 selector callbacks on 2026-12-03 found 20 that can run after a card left play in the same action
and read something a record answers differently: a pilot recorded as the upgrade he was, a Clone recorded
as the unit it copied, a stolen unit recorded under its thief. Nineteen select from a discard pile. The
other is Brain Invaders, whose candidate is a leader back in the base zone; its `matchTarget` is a
selector, so it reads the present too. Events and action abilities never see such a candidate, because
they choose before anything in their action has left play.

Two other options were rejected. The engine marking reads during selection needs no author action, but
the same `getLastKnownProperties(card)` would quietly answer about a different moment inside a selector
than outside, which is the objection that led to D-37's revision. Making a card that leaves play
a new copy would make LKI reachable only through `event.cardRef`, a different type for the same card,
and the Gar Saxon ruling needs the card in the discard pile to match the upgrade that was attached.

What remains open from the review: F1 (a leader side reading itself after its unit side's defeat; Grogu's
condition reads `context.source`, which is not a selector) and F3 (phase 4).

**Two views, one moment each (2026-11-18).** A maintainer's review of the branch objected to the single
properties object D-37 had produced: some of its members answered from the record and others about now,
and nothing at a call site said which. `controller` was last known information and `activeAttack` was
not, and the only rule that told them apart was SWU 8.11.1's list. The answers were right; the reading was
not. D-37 was revised (see [D-37 to D-39 in detail](#d-37-to-d-39-in-detail--the-default-measured)), and
built the same day:

- **Two views.** `getLastKnownProperties` returns the last-known view (`ICardProperties`, renamed
  `ILastKnownCardProperties` on 2026-11-19), which holds characteristics only. `getCurrentProperties` returns the current view (`ICurrentCardProperties`), the
  card as it is now with presence: `isInPlay()`, `zoneName`, `zone`, `isAttached()`, `isResource()`,
  `isAttacking()`, `isDefending()`, `activeAttack`. Characteristics are shared through
  `ICardCharacteristics` and per-kind interfaces, so each member is declared once. The kind guards narrow
  within each view.
- **The guard.** `wasInPlay()` / `asWasInPlay()` (`asInPlay()` since 2026-11-19) on the last-known view, `isInPlay()` / `asInPlay()` on
  the current view. `hasInPlayStats()` named what the guard unlocks, not the moment it asks about.
- **Enforced by the compiler, backed at runtime.** A presence read on the last-known view does not
  compile. Code that gets past the types fails with a message pointing to `getCurrentProperties`: both
  last-known classes refuse presence (`refusePresence` in `ViewHelpers.ts`). Until 2026-11-19 one live
  class served both views and refused presence by a role flag; the class split below removed the flag.
- **A copy that no longer exists.** The registry-backed current view, asked through a reference to a copy
  the card has since left, answers that the copy is nowhere: not in play, in no arena, not attached, not
  a resource, in no attack. That is the rule the review's fix gave the recorded view, moved with
  presence. The live-only getter reads the card as it is now whichever identity it is asked about, so
  cards that have not opted in see no change (D-35). *Revised 2026-11-19 (second review, below):* such a
  copy now has its own class, which answers only the yes/no questions and refuses the rest, because
  `zoneName`, `exhausted` and `controller` there described the card's new copy.
- **Poe Dameron, One Hell of a Pilot, opted in** as the example of a presence read: his then-step asks
  `getCurrentProperties(context.source).isInPlay()`. His existing spec, where he is defeated by
  attacking with Ambush before the then-step, fails if the line asks the last-known view instead.
- **Specs.** One spec pins that the last-known view has no presence members, on a recorded view and on
  a live one: each read is a compile-time `@ts-expect-error`, so the build fails if a member comes back,
  and each also fails at runtime if forced. Two specs pin the current view of a copy that no longer
  exists, in play and in a hidden zone. The existing specs moved their presence reads to the current
  view. Twelve mutations, each caught by the spec meant to catch it, are listed in register §I.

**Two fixes from a maintainer's review (2026-11-19):**

- **No more reading to find out whether a read is allowed.** The record builder read a card's
  `exhausted`, caught the zone gate's failure and matched its message, because a card whose kind can be
  exhausted has no exhausted state in some zones: a unit in the discard pile, an upgrade attached to a
  unit. It now asks first: `PlayableOrDeployableCard.isExhaustedEnabledForZone()` answers from the same
  field the gate checks, as `isActiveAttackEnabledForZone()` does for attacks. (Named
  `canHaveExhaustedState()` and `canHaveActiveAttack()` until the second review.)
- **One class per view and backing.** `LiveCardProperties` served both views behind a role flag, which
  its name did not suggest. The classes are now named by view first and backing second:
  `LastKnownFromRecord`, `LastKnownFromCard` and `CurrentFromCard`.
  - The two card-backed classes share every read through `ViewFromCard`.
  - Each class holds every kind's members, so the unit and upgrade subclasses are gone. The view
    interfaces still decide what a caller can reach. A cast, `narrowView`, did the narrowing until the
    second review replaced it with `implements` declarations.
  - `refusePresence` in `ViewHelpers.ts` lists the presence members once, for both last-known classes.
  - Behavior is unchanged: the same specs pass and the getter check agrees.

**The second review (2026-11-19).** A rubber-duck review of the branch, after the two fixes above, looked
at how intuitive the API is, the naming and layout of the classes, maintainability and duplication. It
made ten findings, F1 to F10 (not the same as the 2026-11-17 review's F1 to F3). A maintainer chose to
leave F1 as it is (see [D-37 in detail](#d-37-to-d-39-in-detail--the-default-measured), under
"Naming"). Everything else was built:

- **F2: conformance checked by the compiler.** Each view class declares that it implements every kind's
  interface (`LastKnownFromCard implements ILastKnownUnitInPlayProperties, ILastKnownUpgradeInPlayProperties,
  ILastKnownBaseProperties`, and so on), so a member missing from a class is a compile error. The
  `narrowView` cast is gone, and each guard returns `this`.
- **F3: the record built through the view.** `buildCardRecord(card, ref)` reads every value through a
  `LastKnownFromCard`, so a record answers exactly what that view answered as the card left. The record
  is in groups typed from the characteristic interfaces (`Recorded<T>`): `cost`, `exhaustable`, `unit`,
  `unitInPlay`, `upgrade` and `upgradeInPlay`, each present only when the card had them. A characteristic
  added to an interface does not compile until it is recorded, and the kind checks are listed in one map
  typed by the interface. `readIfEnabled` is gone.
- **F4: a copy that no longer exists answers about one copy.** Through a reference, `getCurrentProperties`
  returns `ICurrentRefProperties`: `isInPlay()`, `isAttached()`, `isResource()`, and `isSameCopy()` /
  `asSameCopy()`, which narrow to the full current view as the in-play guard narrows a unit to its stats.
  For a copy that no longer exists it is a `CurrentOfFormerCopy`: not in play, attached or a resource,
  `isSameCopy()` false, and every other member refused, with a message that points to the last-known view
  and to the card's current reference. Asked about a `Card`, the getter returns the full view, because a
  card is always its own current copy. The overload for a reference is declared first, so an untyped
  argument, which is what an event's `cardRef` is in card code, gets the view that asks first. That
  costs `.asSameCopy()` on about 28 presence reads in card code whose receiver is untyped
  (`context.target`, `event.card`), counted on 2026-11-19. *Revised 2026-12-12:* `ICurrentRefProperties`
  now holds every presence member (`zoneName`, `zone`, the attack members as well), and a
  `CurrentOfFormerCopy` answers them as nowhere: a copy that no longer exists is in no zone and no attack.
  `asSameCopy()` is removed, so those reads need nothing. Everything else still needs `isSameCopy()`.
- **F5: names that say the moment, and one owner for the views.** The last-known family is
  `ILastKnownCardProperties`, `ILastKnownUnitProperties` and so on, to match `ICurrent…`. `LkiRegistry`
  only stores references and records (`getIdentity`, `recordFor`, the record lifecycle). Each getter
  builds its own views, so the registry's names no longer disagree with the getter's.
- **F6: `hasCost()` narrows, as it does on `Card`.** `cost` and `printedCost` are reachable only after
  `hasCost()`, or on a unit or an upgrade, which always have one. Forced through, they fail for a card
  with no cost. `cost <= 3` no longer compiles on a card that might have none, so it can no longer be
  true for a base (step 3.4's candidate).
- **F7: no way back to the card from card code.** References are typed `ICardReference` wherever card code
  meets them: `getIdentity`, the relation members (`upgrades`, `parentCard`, …) and `event.cardRef`. It
  has no members; `CardRef` is the engine's side, and `CardRef.fromCardReference` the engine's cast. The
  `forceteki/no-lki-engine-access` lint rule, on `server/game/cards/**`, refuses `getCardForEngine`,
  `createForRegistry`, `fromCardReference`, `isCurrent`, `deref`, `lkiRegistry` and the game's
  `cardStates`, and any import from the LKI modules other than `ICardReference`, `ICardStateGetter` and
  the property interfaces. No card used any of them. Acting on a reference is decided in step 3.2.
- **F8: member lists checked against the code.** `presenceMembers` is typed by the interfaces, so a member
  added to the current view and not the last-known view does not compile until it is listed. The audit
  reads that list from the build instead of keeping its own, and checks at load that every member it
  asks the getter about exists on the views.
- **F9: the zone gates named as queries.** `isExhaustedEnabledForZone()` and
  `isActiveAttackEnabledForZone()`, after the engine's own `setExhaustEnabled`, and both declared on their
  card interfaces.
- **F10: an upgrade's attachment gated like a unit's stats.** `parentCard`, `parentUnit` and
  `parentCardController` are in-play members, reached through `wasInPlay()` / `asInPlay()` on the
  last-known view and `isInPlay()` / `asInPlay()` on the current view. Forced through for an upgrade that
  is not attached, they fail with a message that names the guard.
- **Also:** `asWasInPlay()` became `asInPlay()`, on the maintainer's request.
- **Specs.** The former-copy specs were rewritten for `CurrentOfFormerCopy`, and one new spec pins the
  guards for `cost` and an upgrade's parent. Each check that something does not compile is a
  `@ts-expect-error`: `zoneName`, `arena` and `asUnit()` before `isSameCopy()`, the same through an
  untyped `event.cardRef`, `cost` before `hasCost()`, `parentCard` before the in-play guard, and
  `isSameCopy()` on the last-known view. Thirteen mutations, each caught, and the checks of the lint rule
  and of the audit's load-time check, are listed in register §I.

3.1 is built on `ammayberry1/lki-refactor-3` (commits `bf8d7cc96` and `e9fc3071e`, the revision of D-37,
and these fixes) and lands with that branch, before 3.2 starts.

#### 3.2 — The codemod

Starts only after 3.1 has landed and a maintainer has confirmed D-38's mechanism. Scope, re-measured on
2026-11-01 at `445792e61`:
**654** card files contain `cardCondition`, `matchTarget` or `attackerCondition` (743 occurrences, found
with `(cardCondition|matchTarget|attackerCondition)\s*:`; the phase-0 survey had 645 and 733). The **365**
files that read card properties off `context` and `event` are the phase-0 figure and have not been
re-measured. Together that is roughly **800** files, not all 2,000.

- **Write the transformation as a re-runnable codemod** so it can be regenerated after rebase. The
  repo has `typescript` but no `ts-morph` / `jscodeshift`; adding one is warranted. It should also run
  in report-only mode and print per-file counts, including what it skipped.
- **Delete the codemod once the migration is complete** (decided 2026-12-12). It is a tool of the
  migration, not part of the engine. Its npm scripts, its CI job, `sweptSets.json`, its fixtures, and the
  pointers to it in `eslint.config.mjs` and the lint rules go with it, and each is marked as temporary
  until then. The lint rules for swept sets then apply to every set.
- **Sweep two card sets per PR, and review the swept files** (decided 2026-12-03). This replaces
  reviewing the script instead of the files: the codemod cannot usefully be reviewed on its own, and
  one PR over every card cannot be reviewed either. The dry run of 2026-12-03 changes 1,053 files: 1,017
  rewritten, and 36 delayed-effect files that only get their note. Proposed grouping, in release order
  with the small sets folded in: SOR+SHD (221 files), TWI+JTL (198), LOF+IBH+SEC (222), LAW+TS26+ASH (249),
  HMW+IC27 (163). The codemod and the selector lint rule land first, in their own PR. Each sweep PR then
  runs the codemod over its sets (`--sets`). Until 2026-12-10 it also added them to `LKI_SWEPT_SETS` in
  `eslint.config.mjs`, which switched the rule on for them, and fixed by hand what the rule then flagged;
  with candidates read directly, the rule is gone. Since 2026-12-11 it adds them to
  `scripts/lki-codemod/sweptSets.json`, which both the codemod's `--swept` and `eslint.config.mjs` read, and
  runs `eslint --fix` over them for `forceteki/prefer-exclude-self`. When review asks for a change to the
  codemod, that PR also reruns it over the sets already swept. A rerun finds only the direct reads still
  there, so it carries a change that makes the codemod rewrite more. A change to how a read is rewritten has to regenerate a swept
  set from its source before the sweep and carry over everything since, that set's hand fixes
  included: main squash-merges them into one commit with the sweep.
- **Coordinate a window** for each sweep PR with the in-flight card PRs in its sets, which will all
  conflict.
- **Find card-typed receivers explicitly.** Most `event` parameters are untyped, so the type checker
  cannot say what `event.card` is. Fix the receiver set up front. The §3.20 survey used
  `context.source`, `context.target`, `thenContext.target`, `ifYouDoContext.target`, `event.card`, and
  the `card`, `unit`, `upgrade` and `attacker` parameters of callbacks.
- **Get `cardStates` into scope.** It is a parameter of `setupCardAbilities`, `setupLeaderSideAbilities`
  and `setupLeaderUnitSideAbilities` (D-33). Helpers that callbacks call need it passed in, as Ravager
  does, or captured. Cards that build abilities outside those methods, the `common/` base classes, and
  `setupStateWatchers` (which does not receive it) each need a rule.
- **Add the narrowing.** `card.isUnit() && card.damage` becomes a read on a properties object whose
  in-play members need the view's in-play guard first: `wasInPlay()` or `asInPlay()` on the
  last-known view, `isInPlay()` or `asInPlay()` on the current view (SC-17, D-37). The rewrite must not
  turn a read that throws today into one that does not, or the reverse. *Revised 2026-12-11:* with one
  exception, a value read of a member some cards lack, asserted rather than guarded (under "Where the
  live-only getter is not identical" below). *Revised again 2026-12-11:* and a second, the other way.
  On the views, `canBeDamaged()` and `canBeExhausted()` ask whether the card holds the member at the
  view's moment: a base always takes damage, a unit only in play, and a card has a ready state only in
  play, as a leader, or as a resource. A record answers as the card did when it was recorded. `Card`'s
  ask about the kind only. So the codemod's guard (`(cardLki.canBeDamaged() && cardLki.damage
  >= 15)`) answers false for a unit out of play, where today's read throws. Until then the guard asked
  about the kind, the read after it still threw for a unit out of play, and the guard did not say which
  cards it let through. *Added later on 2026-12-11:* a card typed as a base (`context.player.base`, a
  player's `base`) gets a base's view from either getter, through an overload for `IBaseCard`, so its
  `damage`, `hp` and `remainingHp` need neither the guard nor the assertion: a base is never anything
  else, and always takes damage. Four SOR and SHD reads lost theirs (For A Cause I Believe In, You're
  My Only Hope, Guerilla Attack Pod, Bo-Katan Kryze Fighting for Mandalore). The reference overload
  stays first, so an untyped argument still gets the general view.
- **Map each read by its form (D-37, D-38).** A presence read — `card.isInPlay()`, `card.zoneName`,
  `card.zone`, `card.isAttached()`, `card.isResource()`, and the attack members — goes to the current
  view, `getCurrentProperties(card)`, under its own name. Through a reference that view needs
  `isSameCopy()` for anything but `isInPlay()`, `isAttached()` and `isResource()`, and card code's events
  and `context.target` are untyped, so a call with one of them gets the reference's view: the codemod
  emits `.asSameCopy()` before reading `zoneName`, `zone` or an attack member from one (about 28 sites,
  counted on 2026-11-19). On the live-only getter `isSameCopy()` is always true, so this changes no
  answer. Every other read goes to the last-known view. *Revised 2026-12-07 (the review of the first
  sweep):* a callback's parameter typed `any` whose every use is a rewritten read is annotated `Card`
  instead, which picks the card's overload and needs no `.asSameCopy()`. *Revised 2026-12-12:* the view
  of a reference holds every presence member, with a copy that no longer exists answering as nowhere, so
  the codemod emits neither `.asSameCopy()` (now removed) nor the `Card` annotation. A presence read
  through a reference stays as it is; a read of anything else from that view needs `isSameCopy()` first.
  An existing `isInPlay()` that only guards in-play stats on the same receiver goes to the view those
  stats are read from: `wasInPlay()` when they go to the last-known view. *Revised 2026-12-07:* the same
  holds for the card-valued in-play members (an upgrade's `parentCard`), and for `isAttached()` on a
  card that can only be an upgrade, which is attached exactly while it is in play. A unit that can be a
  pilot is also in play unattached, so its `isAttached()` stays a presence read. *Revised 2026-12-13
  (the review of the SOR and SHD sweep):* `isAttached()` stays a presence read on an upgrade too. "If
  attached unit is …" asks about the card the upgrade is attached to when the ability resolves, and one
  that has left play by then is attached to nothing (the ruling on Darth Maul's Lightsaber, 2025-09-29,
  register §F.1, D-37's exception for an ability asking about its own source's attachment), where
  `wasInPlay()` answered about the moment it left play. Nothing changes until a card opts in. Vader's
  Lightsaber and The Mandalorian's Rifle are regenerated; an `isInPlay()` guarding an upgrade's
  `parentCard` (Shield's prompt title) still becomes `wasInPlay()`. A selector's candidate is
  left as it is, read directly (D-38, revised 2026-12-10; from 2026-12-03 it went to the current view,
  `getCurrentProperties(card)`), and so are its identity comparisons and the calls that pass it on. The
  same goes for a card that card code takes from a zone itself (F2): the parameter of a
  callback over a zone's `cards`, or of a zone helper's `condition` (and, since 2026-12-07, a
  `reduce`'s element parameter and both of a `sort`'s). *Added 2026-12-11 (the review of this PR):*
  and the element of a callback or a `for … of` loop over some of a zone's cards (`filter`, `slice`,
  `sort`, …) or over a constant or a helper's parameter that holds them, the cards a multi-select has
  selected together with its candidate (`selectedCards.concat(card)`), and an attach condition's
  `context.attachTarget`, which the engine asks about as it asks a selector about its candidate (the
  switch hands it a view as well, keeping its name). A cast around a candidate leaves it one. Until then
  the sweep read Doctor Aphra's discard pile, For A Cause I Believe In's deck, U-Wing Reinforcement's and
  Darth Vader Commanding the First Legion's selections and 19 upgrades' attach targets through the
  getter. Reads of the legacy struct are phase 4's (step 2 there), and when it reaches them,
  `lastKnownInformation.arena` becomes `arena`.
- **Write the getter call where today's read is** (decided 2026-12-07, the review of the first sweep).
  A function that reads the same card more than once gets one local for its view, and a guard narrows
  the local. A card that may be missing (`event.card`, `context.target`) gets the local only where the
  function already reads it every time it runs, so the getter, which fails on a missing card, fails
  only where today's read failed; elsewhere each read calls the getter where it stands. A guard, which
  narrows only a local, and an optional read get a local made only when the card is there.
- **Note every read left on the live card** (decided 2026-12-07, under the working agreement on
  temporary exemptions). Besides the kept kind checks below, the codemod writes a note above each read it
  leaves: optional chaining it cannot keep, a rewrite that does not compile, a method `cardStates`
  cannot reach. The note quotes the read and says why it stays. Members of `Card` read on other untyped
  receivers (`context.targets.friendlyUnit.damage`), which may or may not be cards, are listed in the
  report for each sweep PR's review and left as they are. *Revised 2026-12-12 (an audit of what the SOR
  and SHD sweep left in an interim form):* the sweep writes a note by hand, in the codemod's form, above
  each of those that is a card, and above what the codemod leaves without one: card-valued members used
  as cards, members the views do not have (`canAttach()`, `getBountyKeywords()`), reads of the legacy
  struct and in-play ids compared by hand. SOR and SHD got 67 such notes in 56 files, and Detention
  Block Rescue one on a cast the getter does not need. The guide's "Sweeping a set" has it as step 3.
  *Revised again 2026-12-12 (the maintainer's decision):* the codemod writes the notes for card-valued
  members used as cards, members the views do not have, the legacy struct and in-play ids itself, and the
  sweep writes by hand only those on receivers the codemod cannot type. Rerun over SOR and SHD with the
  hand notes of those four kinds removed, it wrote 25 of the 27 back word for word, put one in two
  (Hotshot DL-44 Blaster's, one per system), reworded one ("elsewhere in the same function" for "below",
  Luke's Lightsaber), and added three the audit had missed (Shield, Boba Fett's Armor, Guardian of the
  Whills). *Revised 2026-12-13 (the maintainer's request, under the same working agreement):* every
  note, the codemod's and the hand-written ones, ends with a line showing roughly what the code becomes
  once the migration is complete, or that this is not known yet (`// Final form, roughly: …`,
  `// Final form: not known yet: …`). The codemod writes it for its own notes, and
  `npm run lki-codemod-swept` fails on a note in a swept set without one.
- **Add the selector lint rule** with the codemod (D-38): in the nine kinds of selector callback and
  in card code's own zone filters, a read of the candidate must go through `getCurrentProperties`. It is
  switched on for each set as the sweep reaches it, because before the sweep every callback reads its
  candidate directly. Until phase 4 it allows a kind check on a candidate that the same function also
  uses as a card (a card-valued member used as a card, the candidate handed to a function, or a member
  the views do not have), which covers the checks the codemod keeps on the live card without a type
  checker (decided 2026-12-03). The codemod writes a note above each kept check, marked
  `LKI migration, temporary:`, naming the use it narrows for. *Removed 2026-12-10,* when selectors
  went back to reading their candidate directly. The codemod still keeps a kind check on another card
  where a later live use needs its narrowing (`context.source.isUpgrade()` before
  `context.source.parentCard` is handed on), with its note.
- **Rename the accessors.** `getPower()` becomes `power`, `getHp()` becomes `hp`, and `getPrintedPower()`
  becomes `printedPower`.
- **Skip two kinds of file.** Delayed effects: every one spans an action boundary, and at least one
  (`DjBlatantThief`) deliberately wants live state at fire time (SC-20). Leave them on `event.card` and
  hand-migrate in phase 4; before that, D-40 converts their reads of cards by hand as it types each
  channel (C5, C6). And the seven cards that already read through the getter. The codemod writes a
  temporary-migration note above the class of each delayed-effect file (decided 2026-12-03). Their
  selector candidates need nothing, since a selector reads its candidate directly (until 2026-12-10 they
  were fixed by hand in their set's sweep PR).
- **Emit `getLastKnownProperties(event.card)` uniformly** — never `event.cardRef`. Choosing between the
  two has a behavior delta, so it is a phase-4 judgment call, not a codemod rule. D-40's flip makes the
  choice moot: `event.card` becomes the event's reference (§7, C8).
- **Leave a card expression used as a system target on the live card** (decided 2026-11-19, the second
  review's F7). Card-valued members of the views are references (`parentCard`, `upgrades`), and game
  systems take `Card`s: 30 card sites pass a parent card as a target, such as `target:
  context.source.parentCard` in Luke's Lightsaber. The codemod rewrites only reads that decide something,
  and leaves an expression that is handed to a system as it is, which keeps the sweep mechanical and
  behavior-neutral. D-40's inputs step (§7, C3) makes systems accept a reference or a view and resolve
  it by following the card, as they treat a card today (D-34), so nothing changes in behavior. Whether
  they keep following it after D-40's flip is its open question 3. The recommendation is that they do,
  and that a rule per system that makes a former copy not a legal target, so that the effect fizzles
  (SWU 8.5.4), come later, one system at a time and in shadow mode first (SC-21): D-34 found 23 events
  that must keep following a card across copies. A getter method that hands card code
  the card to affect was considered and rejected: it would reopen live-card access in card code. Four
  cards that take the target from the legacy struct (Finn, Rose Tico, System Shock, Reforge) are phase
  4's.
  A card-valued member whose value is only read in turn goes through the view after all (added
  2026-12-03): `card.parentCard.title` becomes
  `cardStates.getLastKnownProperties(<view>.asUpgrade().asInPlay().parentCard).title`, and the element of
  `upgrades.some((u) => u.isShield())` is read through the getter the same way. Read in turn means a
  member of it, `.length`, a `some` or `every` callback that only reads members of its element,
  `.filter(…).length`, a comparison with `null` or `undefined`, or `!`. One used as a card stays live,
  and so does every card-valued member read on the same receiver in the same function, so the kind
  checks that narrow it stay together. This removed 21 of the 51 kind checks the codemod had kept on
  the live card. 63 such reads go through the view on the dry run. The codemod sends 8 back to the live
  card, in 7 files. In all but Jedi Trials, a read of their value is presence (`zone`, `zoneName`,
  `isAttacking()`, `activeAttack`), which the view of a reference does not have before `asSameCopy()`.
  In Jedi Trials (`parentCard.upgrades.length`), the inner read does not type-check on the parent's view.
  *Revised 2026-12-12:* the view of a reference now answers presence, so those reads go through it, and
  Jedi Trials' is the only one the codemod sends back to the live card (on the dry run, card-valued reads
  left live went from 7 to 1).

The register's sites are not skipped. They must not have `usesLkiRegistry` set without individual
review, but under D-35 a swept read in a card that has not opted in reads live state exactly as before.
Since D-37, §A's sites need no review. §F.1's exceptions still do.

**Where the live-only getter is not identical to reading the card.** Four differences are known, found by
reading the property classes. The list is not a proof of completeness, so the sweep still needs the full
normal and undo suites as its check. The codemod has to account for both, and its tests should pin each:

- **`cost` on a card with no cost property** (for example a base). A direct read is `undefined`. On the
  views `cost` is reachable only after `hasCost()`, or on a unit or an upgrade (since 2026-11-19), and
  fails if forced through for a card with no cost. So `card.cost <= 3` on a receiver that might have no
  cost becomes `props.hasCost() && props.cost <= 3`, which answers as the direct read does. Until
  2026-11-19 the properties object returned `null` there, and `null <= 3` is true.
  *Revised 2026-12-11:* the guarded form stays around a comparison and where only the read's truth
  matters. Where the value itself is used (an amount, an argument, a sum), the codemod writes
  `props.asCosted().cost`, which fails on a card with no cost, and likewise `asDamageable()` for
  `damage`, `hp` and `remainingHp` and `asExhaustable()` for `exhausted`. Until then it wrote
  `(props.hasCost() ? props.cost : undefined)`, which handed today's `undefined` on to the amount. This
  is the one place the sweep turns a read that does not throw today into one that does, against the
  rule under "Add the narrowing" above: an `undefined` amount is a bug passed further on (D-14 prefers
  the throw), and all 18 such reads, 7 in SOR and SHD and 11 in the sets not yet swept (counted
  2026-12-11), are on cards that always have the member. The codemod's report lists each one for the
  sweep PR's review.
- **Card-valued members are references.** `upgrades` and `capturedUnits` are `ICardReference[]`, and
  `parentCard` and `parentUnit` are `ICardReference`s, not `Card`s. Reading the related cards is not a
  one-line rewrite: code that goes on to use one needs the getter for it as well, and an expression
  handed to a system stays on the live card (above). An upgrade's parent is an in-play member, so a read
  of it needs the in-play guard (the second review's F10).
- **`keywords` is plain data.** Each entry is `{ name, value }`, not a keyword instance, so code that
  calls a keyword's methods needs rewriting. `hasSomeKeyword()` and `getNumericKeywordTotal()` behave as
  on `Card`.
- **`subtitle` is `null` for a card without one**, where the card itself can answer `undefined`. A
  comparison of two subtitles read one each way flips: Jump to Lightspeed compares two cards' subtitles,
  so its two sides have to be swept together.

Neither tsconfig enables `strictNullChecks`, so the compiler does not point at any of the `null`s.

#### 3.3 — Verification

Each sweep PR is done when the normal and undo suites are unchanged in count and result,
`tsc`, `eslint`, `validate-cards` and `validate-specs` pass, the codemod's own tests pass, and each of
the known differences above, and any that 3.1 adds, has a spec that fails without its handling. The
behavior-delta audit must also classify the suite as register §G.2 does. Swept card code reads through
the getter, so the audit has to be adapted to wrap the properties classes before the first sweep PR.
*Done on the tooling branch (2026-12-03):* the audit also wraps the four view classes, counts a read
through a view as a read of the `Card` member it replaced, and lists in a new section J each read where a
view answered differently from the card. Its self-check passes with its three cards swept.

#### 3.4 — Authoring guidance and guard rails

After the sweep, a card written in today's style
reintroduces a direct read. `CLAUDE.md`, `.claude/agents/card-implementer.md`,
`.claude/reference/forceteki-dev-guide.md` and `docs/implementing-cards.md` (deprecated, but still in
circulation) show the card-setup signature and none mentions `cardStates`, `usesLkiRegistry` or these
documents today. Update them by the first sweep PR at the latest: from then on, new code in a swept set
should read cards the way the sweep writes them. *Done on the tooling branch (2026-12-03).*

**An abbreviated migration guide** (planned on 2026-12-03, written the same day as
[lki-migration-guide.md](./lki-migration-guide.md)): a new document in `long-term-project-docs/`,
much shorter than these, for people and agents alike. Case by case, it shows how card code's syntax
and behavior change with the codemod, before and after, and the changes still to come, such as
selector parameters becoming current views (D-38). The comments on temporary exemptions point to it.

A lint rule on `server/game/cards/**` against direct property reads (D-28; `eslint-rules/` has
precedents) goes on for the typed channels at D-40's typing (C6) and for every set at its gate (C11),
rather than at the end of phase 4. A second candidate rule would flag a `zoneFilter` set from a card's
`zoneName`. That almost always means "in the same arena", which wants `arena` (D-37).

The review (2026-11-17) added three more candidates, all traps the compiler does not catch without
`strictNullChecks`:

- `zoneFilter: props.arena` where `arena` can be `null`: a `null` zone filter silently becomes "any arena
  or base" (`BaseCardSelector`), so "in the same arena" turns into "anywhere". Asajj Ventress asserts the
  arena and Ravager falls back to its default arena; nothing makes a new card do either. An alternative
  to a lint rule is an `arena` that fails when it is `null`, beside an explicit way to ask whether there
  is one.
- A comparison on `cost` without `hasCost()`: `null <= 3` is true. *Fixed 2026-11-19 (the second review's F6):* `cost` is reachable only after `hasCost()`, or on a unit or an upgrade.
- A current view's `isInPlay()` guarding stats read from the last-known view, as in
  `current.isInPlay() ? lastKnown.asInPlay().power : lastKnown.printedPower`. It compiles and passes
  a spec of the main path, and gives printed power for a unit that just left play, which is the shape
  Ravager had before step 3.1. The guard for the last-known view's stats is its own `wasInPlay()`. (Since
  D-37's revision the guard and the stats can no longer share a receiver by mistake: `isInPlay()` is not
  on the last-known view.)

### Phase 4 — grow the opted-in set

Flip cards over progressively, migrating the engine components each one depends on. This is where what
a card's reads return moves, one card at a time, each with its own test; D-40's flip and the watchers'
keying (C8, C9) change comparisons and watcher answers for every card at once. The per-case register
(0.5) lists the sites that need individual review before their card opts in.

**Migrating one card** — the pattern the seven done so far followed:

1. Read the card's register entries (§B, §F). If it is listed, the entry names the behavior decision. An
   entry in §F.1 means a read that must ask for the present explicitly. §A's entries need no decision
   since D-37.
2. Replace its reads of `event.lastKnownInformation`, and its live reads of a card that may have left
   play, with `cardStates.getLastKnownProperties(...)`. Before D-40's flip, prefer `event.cardRef` where
   the event carries one: the live-`Card` overload names the identity the card is in *now* (I2, register
   §B.2). After the flip `event.card` is that reference, and `event.cardRef` goes (C9).
3. Set `public override readonly usesLkiRegistry = true;`.
4. Add or confirm a spec that fails without the registry, and mutation-verify it: make the registry
   miss its records, or break the line, and watch the spec fail for the expected reason.
5. Run the full normal and undo suites, then update the register row.

**No per-card switch from `event.card` to `event.cardRef`** (dropped by D-40). `event.card` becomes the
bound reference for every card at once at D-40's flip (C8), whose identity audit (C7) lists each answer
that changes, the I2 case of a card leaving play twice in one action among them. A card that opts in
before the flip reads `event.cardRef`, as the seven did.

Also covers the delayed effects skipped in phase 3. D-40 converts their reads of cards by hand first, as
it types each channel (C5, C6), changing nothing; phase 4 reviews which moment each read asks about.

**When.** Phase 4 can start once phase 2 is done, and its opt-ins resume at scale after D-40's flip
([§7](#card-code-holds-no-card-d-40), C8). Before the flip, `context.source`, the attack's cards and the
watcher entries name the copy a card is in now, so an opted-in card can read a moved card's later copy
where it means the earlier one. A card that reads a watcher entry's values as of its event opts in after
that watcher records them (C9).

**Targets, from the current tree.**

- Three pending specs describe cases today's mechanism cannot serve: Clone (a defeated Clone keeps the
  name of what it copied), Shadow Caster (a defeated unit keeps an ability granted to it) and Latts
  Razzi (read from the deck). Three more pending specs mark where LKI deliberately does **not** apply:
  Targeting Computer (a granted ability is not active from the discard pile), Clone's trait revert, and
  Darth Maul's Lightsaber (an upgrade defeated before its When Played resolves is attached to nothing).
  Those are guard rails rather than targets: migrating the cards must not start serving last known
  information where the rules say it does not apply. LKI covers *information*, not which abilities
  are active (register §F). Under D-37 they are also the exceptions to the default, where the card
  reads the present explicitly.
- **Ability queries have no home yet.** Card code asks a card for its abilities in about 15 places
  (§3.20), for example [RexOutservedHisPurpose](../server/game/cards/09_HMW/units/RexOutservedHisPurpose.ts)'s
  `getConstantAbilities()`. The views leave abilities out on purpose (register §F), so the end state,
  in which card code holds no `Card`, needs a member or a getter call for them. Added 2026-12-03. D-40
  gives them one before its flip ([§7](#card-code-holds-no-card-d-40), "Card code changes").
- The 12 card files that still hand-roll `inPlayId` comparisons (register §E): D-40's flip rewrites them
  (§7, "Identity", C8, C9).
- **A trigger added only at an event window's second emission.** `EventWindow` emits a window's events to the
  triggers before its handlers and again after them, for abilities that came online during resolution
  (`core/event/EventWindow.ts:282-284, 332-342`). A `when` condition that checks whether another card is in
  play fails at the second emission for a card that left play in the window; once it reads last-known
  information it passes there. `TriggerWindowBase.addTriggeredAbilityToWindow` lets an ability trigger once
  per event, and an ability that was blanked at the first emission is marked missed, so an ability can
  newly trigger at the second only if it was registered after the first, or its `when` or requirements did
  not hold at the first and the window's handlers changed that (each emission checks them afresh,
  `core/ability/TriggeredAbility.ts:131-138`). Punishing One (Dengar's Jumpmaster), whose `onCardDefeated`
  reads `wasInPlay()` since the SOR and SHD sweep, is the first kind when it enters play in the same window
  as an enemy unit's defeat. Whether such an ability may trigger on that defeat is one decision for every
  trigger on another card leaving play, made when the first of them opts in (found 2026-12-13).
- **49 card files** still mention `lastKnownInformation` (re-measured 2026-11-01). Each is a migration.
- **Upgrade records carry no `parentCard`.** `LkiRegistry.buildRecord` records nothing upgrade-specific,
  but five cards read `lastKnownInformation.parentCard`:
  [FinnThisIsARescue](../server/game/cards/02_SHD/leaders/FinnThisIsARescue.ts),
  [RoseTicoDedicatedToTheCause](../server/game/cards/02_SHD/units/RoseTicoDedicatedToTheCause.ts),
  [SystemShock](../server/game/cards/04_JTL/events/SystemShock.ts),
  [Reforge](../server/game/cards/08_ASH/events/Reforge.ts) and
  [BladeOfTalzinAGiftOfShadows](../server/game/cards/08_ASH/upgrades/BladeOfTalzinAGiftOfShadows.ts),
  which also reads `parentCardController` (SC-2). The record needs both before those cards can opt in.
- **Maul, Master of the Shadow Collective** has a real wrong-copy bug that predates the LKI work
  (register §B.1). **Decision, 2026-10-23: the fix is deferred** ("We'll do the fix later"). It is not
  part of phase 3, and can land on its own or with the card's migration. In a trial run, removing the
  `Duration.WhileSourceInPlay` exemption in `OngoingEffectEngine.removeLastingEffects` made its pending
  spec pass with the full suite green. Only Maul and DJ create delayed effects with that duration, and
  DJ's replayed-resource case needs a spec of its own first.

Ends with: delete the opt-in flag, remove `ILastKnownInformation` and the legacy fields, and collapse the
LKI helpers back to the single `addDepartureRecordToEvent`
([register §D.1](./lki-migration-register.md)). D-28's lint rules and `event.card`'s reference are D-40's:
the rule against direct reads goes on for the typed channels at D-40's typing (C6) and for every set at
the gate (C11), and `event.card` holds a reference from the flip (C8). Phase 4's end and the removal of
the getter's `Card` overloads (C12) do not wait for each other.

### Card code holds no `Card` (D-40)

Decided 2026-12-12: card code never holds a live `Card`. Today it receives one from almost every engine
object it reaches. This section converts each of those channels, in an order that keeps every step but two
free of behavior change.

*File and line references are as of commit `18151eebc`; where the code has moved since, the quoted member
is the authority. Engine paths are under `server/game/`. "Census" rows come from the card census of
2026-12-12: 5713 rows in 1601 of 2152 card files.*

#### The rule

| Card code … | Gets | Bound or made |
|---|---|---|
| names a card: compares it, hands it on, keeps it, or reads it at a moment it chooses | an interned reference, read through the getter: characteristics last known, presence now (D-37) | when the copy is named: at the event, the selection, the payment, the declaration. A context's card, and a creation event's tokens, then follow a move their own ability or event makes (below) |
| is handed a card to judge now | its current view, named `…Current`, compared with `is()` and `isOneOf()`, handed on as `.ref` (D-38) | at the hand-off, each time |
| asks about history ("if you played a Villainy card this phase") | a reference plus values the watcher recorded at the event | at the event |
| needs only a boolean or a count the engine computes | that | — |

No channel hands out a last-known view: the getter makes one from a reference, so each read names its
moment. A reference is a name, not a value (D-16): it may sit in a closure across actions, but never in
tracked state (D-23), and a plain field on a card class is invisible to undo. Players, the game and attacks
have no last-known information, so they stay live engine objects; their card-valued members follow the
rule. A card becomes a new copy when it enters play, or moves from a zone the opponent sees into one hidden
from them (SWU 8.5.4, 8.7; `core/card/baseClasses/InPlayCard.ts:443-464`), so "the copy the object is
about" is the one the event happened to, the one the attack declared, the one the resolver chose.

**An ability's own moves.** A then or ifYouDo step reads its parent's context
(`core/ability/CardAbilityStep.ts:296-297`), so a card the parent selected and then moved is still named as
selected. Bound once, `ifYouDoContext.target` would name the copy in hand after the ability played it. Major
Vonreg's `card !== ifYouDoContext.target` (`cards/04_JTL/leaders/MajorVonregRedBaron.ts:39`) would stop
excluding the unit it just played; Galactic Ambition's cost read (`cards/01_SOR/events/GalacticAmbition.ts:33`)
and Lama Su's `parentCard` (`cards/06_SEC/leaders/LamaSuWeModifiedTheirGenetics.ts:42`) would read a copy with
no record once they opt in; Baylan Skoll and A New Adventure would read the in-play copy's controller after
returning the card to hand, and offer it to the wrong player (the class option (c) measured for events:
[step 3.1](#31--widen-the-properties-surface), "Option (c), measured"). Thirteen card files play or return
a card and then read the context's `target` or `selectedPromptCards`, all of them in the step whose context
they read. So:

- A context's card field (`source`, `target`, `targets.<name>`, `selectedPromptCards`, `costs.<name>`)
  names the copy bound when it was written until one of that context's own events (its step's events,
  `context.events`, reset per step at `CardAbilityStep.ts:194`, and its payment's) moves the card into a
  new copy. From the end of that event's window, it names the copy the card arrived as. An event's
  `generatedTokens` follow the tokens into play in the same way, through the event's contingent
  put-into-play events (`gameSystems/CreateTokenUnitSystem.ts:72-95`), for unit tokens and token upgrades
  alike, so Covering the Wing's `!…generatedTokens?.includes(card)` (`cards/04_JTL/events/CoveringTheWing.ts:23`)
  keeps excluding the X-Wing it created.
- The binding is derived, not rewritten. Phase 2's arrival step records each arrival once, on the event
  that made it (the departing copy and the arriving one), and the field's accessor maps its bound reference
  through the arrivals of its holder's own events. The selection, the payment or the creation stays the
  field's one writer.
- A read of the departed copy comes from the event about the move, which names the departing copy (an event
  about leaving play keeps it, and its record answers), or from a read before the move. Qui-Gon Jinn and
  Purrgil Ultra already read a returned unit's cost that way, through the move's event; they find it with
  `event.card === ifYouDoContext.target` (`QuiGonJinStudentOfTheLivingForce.ts:81`, `PurrgilUltra.ts:30`),
  which then compares the departing copy with the copy in hand, so they find it by name instead (C7, class
  (d)). A card whose text means the moved card as it was before the move, and reads it through the
  context, reads the event instead when it opts in; phase 4 checks that card by card, since the live-only
  getter answers about the card as it is now either way.
- Until the flip every binding is the card itself, so the rule changes nothing before C8. C7 checks it.

#### The channels

Census rows (files).

| Channel | Rows (files) | Becomes | Bound |
|---|---|---|---|
| Selector candidates: the nine selector callbacks, the cards a multi-select has selected, an attach condition's `context.attachTarget` | 1585 (766) | current views | at the hand-off: the switch (D-38). What the switch leaves typed `Card` (`useSingleSelectModeFunc`, `cardStat`, the `selectedCards` parameters, `TargetInterfaces.ts:157-206`) goes with the present switch |
| Zone queries and card code's own zone filters (F2): `getArenaUnits`, `getArenaCards`, `getInPlayCards`, `getLeaderCards`, `hand`, `discard`, `resources`, `drawDeck`, `getTopCardOfDeck`, `getTopCardsOfDeck`, `getCardsInZone`, `getRandomResources` (`core/Player.ts:279-1081`), `Game.getArenaCards`/`Units`/`Upgrades` (`core/Game.ts:881-891`), a zone filter's `condition` (`core/zone/ZoneAbstract.ts:20`) | 789 (366); the sweep leaves 196 F2 reads | current views | at the hand-off: the present switch (C5). Card code reaches leaders only through `getLeaderCards()` (5 lines); there is no `player.leader`, and `getSingleLeader()` and `getAllDeckLeaders()` (`Player.ts:142-149`) become engine-only |
| Engine callbacks evaluated per card: a dynamic effect's target (`core/ongoingEffect/effectImpl/DynamicOngoingEffectImpl.ts:9-10, 58`), a cost adjuster's `amount`, `canExhaustUnitCondition`, `canDamageUnitCondition` (`core/cost/CostAdjuster.ts:72, 86, 109`), a system's `amount` (`gameSystems/DamageSystem.ts:40`, `HealSystem.ts:9`, `GiveTokenUpgradeSystem.ts:21`), `matchCondition` (`gameSystems/AllCardsForPlayerLastingEffectSystem.ts:20`, used by `GalenErsoYoullNeverWin.ts:28`), `Attack.targetIsUnit`'s condition | ongoing-effect 31 (20), callback 36 (19), engine-callback 7 (3) | current views | at the call (C5) |
| `context.source`, and `IAttachCardContext.source` (`Interfaces.ts:476`) | 772 (554) | a reference | when the context is made. A triggered ability whose event names its own card (in `card`; in `upgradeCard` for an event about an upgrade, `TriggeredAbility.ts:229-232`; as the attack's attacker or one of its targets) takes the event's reference. Then follows the ability's own moves |
| `context.target`, `context.targets.<name>` | 315 (158), 242 (66) | a reference for a card; players and selects unchanged | at selection, then following the ability's own moves; while selecting, the copied context holds the candidate's |
| `context.selectedPromptCards` | 23 (8) | references | at selection, then following the ability's own moves |
| `context.costs.<name>` | 3 | references | at payment, then following the ability's own moves |
| `context.ability.card` | 4 (4) | off the card surface: the three restriction callbacks (`RegionalGovernor.ts:29`, `TransmissionJamming.ts:28`, `RyderAzadiRestoredGovernor.ts:28`) and the one additional-cost callback (`SawGerreraExtremist.ts:23`) read `context.source`, which the context sets from `ability.card` (`core/ability/PlayerOrCardAbility.ts:431`) | — |
| `event.card` | 373 (198) | a reference (D-28) | when written; an arriving card is rebound before the window's triggers (phase 2, item 2) |
| The other card fields of an event (`cards`, `parentCard`, `upgradeCard`, `attachTarget`, `leaderAttachTarget`, `attacker`, `target`, `selectedCards`, `disclosedCards`, `captor`, the `…Source` fields, `damageSource.card`, `damageSource.damageDealtBy`, `defeatSource.card`, the legacy structs' card fields), and `DefeatCardSystem.defeatSourceCard` | 111 (57) | references | when written |
| `resolvedEvents[i].generatedTokens` | 10 (9) | references | at creation, then following the tokens into play through the event's contingent put-into-play events |
| The attack's cards: `attacker`, `getSingleTarget()`, `getAllTargets()`, `getLegalTargets()` | 201 (96); 46 (29) through `activeAttack` | references | at declaration; replacing the attacker rebinds |
| Watcher entries, and the queries that return cards | 112 (61) | references from stored (id, identity) pairs; values as of the event from a record the watcher writes | at the event |
| `player.base` | 160 (130) | a reference typed by kind, `IBaseReference` | a base never changes copy |
| A restriction's `source` (`core/ongoingEffect/effectImpl/Restriction.ts:15`), a cost adjuster's `adjusterSource` (`CostAdjuster.ts:53, 65`) | among the callback rows | references | at each call, to the effect's card as it is then: the effects outlive the action, and a reference held across actions is for identity only (requirement 11) |
| Card-valued members read off a live card (`parentCard`, `upgrades`, `parentUnit`, `capturedUnits`) | 217 (126) | no longer a channel: no live card is left to read them from, and on the views they are references already | — |
| `this` in a card class | 648 (270); 31 (23) as a card | stays the card, fenced to the class's own members | — |
| A card's own helpers, results, mixed and unclassified rows | 51 (12), 13 (10), 8 (3), 10 (4) | follow their sources; mixed and unclassified by hand | — |
| The views' `zone` (`core/lki/CardPropertiesInterfaces.ts:428`) | 26 reads | removed, tentatively (open question 10): `zoneName` stays, and the current view gains `captor`, a reference | — |

Everything card code hands a card to is an input, and takes a reference or a view: system targets (`target:`
on 864 lines), `otherThan` (54 lines in 48 files), `isTraitInPlay`, `isAspectInPlay` and `isKeywordInPlay`
(their `ignoreUnit: any`, `Player.ts:508, 518, 528`, which cards hand `context.source`),
`controlsCardWithTrait`, `capturedByFilter`, `highlightCards`, `matchTarget` given as a card, the copy
effects, `dealDamageSpecific` and `defeatSpecific`, the watcher queries, `canAttach`, and message and chat
arguments.

#### Engine changes

1. **`core/lki/EngineCardAccess.ts`**, new and engine only (`forceteki/no-lki-engine-access` refuses it in
   card files):
   - `cardOf(copy)` returns the physical card behind a reference or a view, following the card across
     copies, as every live field does today; `cardsOf(copies)` does the same for arrays. They serve the
     engine's reads of channel values. Until C8 `cardOf` also accepts a `Card`, since a channel holds the
     card itself; from C8 it asserts it gets a reference or a view.
   - `exposeCard(cardOrCards)` is the one function the flip changes. Until the flip it returns the card,
     cast to the reference type; after it, the card's interned reference. It takes an array element by
     element.
   - `exposeCardAtIdentity(card, identityId)` serves stored pairs, through a new
     `LkiRegistry.refFor(card, identityId)`. `getIdentity` names only the current copy
     (`core/lki/LkiRegistry.ts:37-47`).
2. **Where the engine keeps live cards:** the zone objects (their `cards`, and `BaseZone.base`,
   `core/zone/BaseZone.ts:19`), `Player`'s zone fields and engine-only members (`getZone`, `findCard*`,
   `allCards`, `getSingleLeader`, `getAllDeckLeaders`), `Game`'s arenas and `gameObjectManager`, the
   abilities' and effects' own card fields (`PlayerOrCardAbility.card`, `core/ability/PlayerOrCardAbility.ts:65`;
   `OngoingEffect.source`), and the engine's maps keyed by card. Contexts, events, attacks and watcher
   entries hold references, each field with one writer.
3. **Contexts.** The writers go through `exposeCard`: the constructor (`core/ability/AbilityContext.ts:91`),
   `TriggeredAbility.createContext` (`core/ability/TriggeredAbility.ts:248-254`),
   `TargetResolver.setTargetResult` (`core/ability/abilityTargets/TargetResolver.ts:100-105`),
   `CardTargetResolver.getContextCopy` and `setTargetResult` (`CardTargetResolver.ts:89-98`), the costs
   that store a card (`core/cost/MetaActionCost.ts:43`, `GameSystemCost.ts:60`), and the prompt selections
   (`gameSystems/SearchDeckSystem.ts:275`, `ViewCardSystem.ts:145`).
   - **The binding of a triggered ability's source.** When the triggering event names the ability's own
     card (in the fields the channel table lists), `context.source` is the event's reference; otherwise it
     is the card's current copy. Contexts are made when an event is first emitted, before any handler runs
     (`core/event/EventWindow.ts:281-285`, `TriggeredAbility.ts:122-140`), and the trigger window keeps that
     first context (`TriggerWindowBase.ts:164-170`); so for most triggers, a bounce included, the copy
     current when the context is made is already the one the event names. The rule covers abilities that
     come online during resolution and trigger at the second emission (`EventWindow.ts:339-342`), when the
     card may already be a later copy, and keeps `event.card === context.source` (80 lines in 72 card
     files, and `TriggeredAbility.ts:225`) true there. It makes `context.source` depend on the event's
     binding, so a wrong event binding misbinds the source as well; C7 checks both.
   - **The ability's own moves.** Each context card field is an accessor that maps its bound reference
     through the arrivals recorded on the context's own events (see "An ability's own moves"); a payment's
     events are kept with the context for this.
   - A framework context's `source` stays an `OngoingEffectSource` (`AbilityContext.ts:91`).
     `cardStateWhenInitiated` (`:70`) is dead and goes.
   - Engine reads to convert: `context.source` 229 lines, `targets` 22, `target` 10, `selectedPromptCards`
     6, `costs` 19 (mostly cost-adjuster state rather than cards).
4. **Events.** Every card field `ICardFacingEvent` declares is an accessor on `GameEvent` that writes through
   `exposeCard`, so no writer can bypass it: `GameEvent`'s copy of its params (`core/event/GameEvent.ts:162-166`)
   and every later assignment pass through it. Most card fields are assigned after construction:
   `AttachUpgradeSystem.ts:90-91`, `AttackStepsSystem.ts:269, 272, 275`, `DrawSystem.ts:34` (in the
   handler), `SearchDeckSystem.ts:274-275`, `DiscloseAspectsSystem.ts:190-193`,
   `DeployAndAttachPilotLeaderSystem.ts:50-51`, `FlipAndAttachPilotLeaderSystem.ts:51`,
   `DelayedEffectSystem.ts:120`, `UseOnAttackSystem.ts:122`, `UseWhenDefeatedSystem.ts:137`,
   `UseWhenPlayedSystem.ts:131`, `GiveTokenUpgradeSystem.ts:128, 177-178`, `CreateCreditTokenSystem.ts:54`,
   `CreateForceTokenSystem.ts:27`, `DistributeAmongTargetsSystem.ts:201`,
   `TakeControlOfResourceSystem.ts:69, 76`, `UseTheForceSystem.ts:68`, `CardTargetSystem.ts:182`, the damage
   and defeat sources (`DamageSystem.ts:303, 327, 338, 363`, `DefeatCardSystem.ts:134`), the attack's
   (`core/attack/AttackFlow.ts:65, 97, 116`), the capture, bounty and put-into-play systems, and
   `core/ability/PlayCardAction.ts:270-283`.
   - An array is assigned whole: `CreateTokenUnitSystem.ts:72-75` pushes into `generatedTokens` after
     assigning it, which an accessor does not see, and builds the array first instead. The nested sources
     (`damageSource`, `defeatSource`) are written through the same accessors, which convert their card
     fields.
   - `ICardFacingEvent` in `Interfaces.ts` declares `card` as one reference, `cards` as an array, the other
     card fields as references, `attack` as `Attack`, and an index signature for the rest. The batched view
     systems (`ViewCardSystem`, and `RevealSystem` and `LookAtSystem`, which extend it) put their array in
     `cards` only, where today `CardTargetSystem.addPropertiesToEvent` also puts it in `card`
     (`CardTargetSystem.ts:179-182`), and their event condition, which `CardTargetSystem` evaluates on
     `event.card` (`:164-167`), reads `cards`; Therm Scissorpunch's `event.card ?? []`
     (`ThermScissorpunchBoastfulGambler.ts:52`) reads `cards`, as Padmé does
     (`PadmeAmidalaWhatDoYouHaveToHide.ts:53`). `WhenType` (`Interfaces.ts:444`), `aggregateWhen`
     (`:655, 663`), `TriggeredAbilityContext.event` (`core/ability/TriggeredAbilityContext.ts:19`),
     `context.events` and `resolvedEvents` take it, and `ILastKnownInformation`
     (`core/event/LastKnownInformation.ts:12-26`) is retyped with it. D-28 left events untyped
     ([D-28 in detail](#d-28-in-detail--keeping-the-live-card-out-of-reach)); they are typed here because
     only typed sides let the compiler catch a comparison between a reference and a card.
   - Until the flip, the `card` accessor also binds `cardRef` to the card's interned reference, as phase
     2's item 1 planned, and item 2 rebinds it on arrival, so `setLastKnownInformation`
     (`GameEvent.ts:54-63`) stops binding it. From C8 `cardRef` is an alias of `card`, and C9 removes it.
   - A check after each handler, where the window pushes `resolvedEvents` (`EventWindow.ts:297-300`),
     refuses an event whose card fields, arrays and nested sources included, hold a `Card`. It is on in
     C7's branch, so a missed writer shows up before the flip, and on from C8.
   - Engine reads to convert: `event.card` 123 lines in 54 files, the other fields about 50.
5. **`Attack`** (`core/attack/Attack.ts`). It stores references: the attacker at construction and when it is
   replaced (`:75-95`), the defenders at construction. `attacker`, `getSingleTarget`, `getAllTargets` and
   `getLegalTargets` return references. `targetIsUnit` hands its condition a current view at C5, keeping
   today's test of whether a target is in play (`:139`); from C8 it skips a target whose declared copy has
   left play (`isTargetStillInPlay`, `:224-229`), and C7's audit lists any answer that changes.
   `isInvolved` (`:232-236`) has no caller and compares against the targets array as one element; it goes.
   `targetInPlayMap` and the attacker's in-play id (`:22, 25, 66-68`) go once references name copies. The
   two mutators, `replaceAttacker` (`:75`, one caller, `ReplaceAttackerSystem.ts:25`) and
   `unitChangedController` (`:111`, one caller, `core/card/propertyMixins/UnitProperties.ts:559`), get names
   no system shares, so the lint rule can refuse them by name without refusing the `replaceAttacker` system
   (`GameSystemLibrary.ts:545`, used by `AsajjVentressDeathFromAbove.ts:48`). `Attack` is not tracked
   state, so it may hold references (D-23). Engine reads to convert: `.attacker` 68 lines in 15 files,
   `getAllTargets` 17 in 11.
6. **Watchers.** Every entry stores (id, identity) pairs, including the four kinds that store no identity
   today (`CardsEnteredPlay`, `TokensCreated`, `LeadersDeployed`, `CardsDrawn`) and `DamageDealt`'s targets;
   `AttackEntry.targetInPlayId` gets written. `getCurrentValue` (`core/stateWatcher/StateWatcher.ts:99-101`)
   hands out references through `exposeCardAtIdentity`. The queries take a reference or a view and match by
   identity, so `currentCardOf` (`core/lki/CardStateGetter.ts:143-165`) goes. Values as of the event come
   from a record the watcher writes through the last-known view, replacing `IStateWatcherLKIEntry`
   (`StateWatcher.ts:21-29`) and the hand-kept fields such as `attackerAttributes`.
7. **`Player`, `Game` and the test harness.** The card-facing queries return `viewOf(card)`; a zone filter's
   `condition` receives views; `base` returns `exposeCard(this._base)`, typed `IBaseReference`. The engine's
   own uses of those names move to the zone objects behind them, about 100 lines (`drawDeck` 22, `base` 20,
   `hand` 13, `resources` 10, `getArenaUnits` 8, and the rest). The zone filter types are declared once.
   The test harness is engine-side too: its 17 reads of those members (`test/helpers/PlayerInteractionWrapper.ts`,
   such as `hand` at `:82`, `base` at `:118`, `deck` at `:500`, `resources` at `:515`, `:1096`, `:1100`; and
   `GameFlowWrapper.js:159`) move to the zone objects and `baseZone.base`, so `GameStateBuilder.js:286-291`'s
   `p1Base` and `p2Base`, and every spec and capture spec, keep live cards. Specs read `p1Base`/`p2Base`
   members about 2,340 times and `player1|2.hand|discard|resources|deck` 1,107 times; none of them changes.
8. **Views.** `zone` leaves the card-facing interfaces (`CardPropertiesInterfaces.ts:428`,
   `core/lki/CurrentFromCard.ts:132-134`); the current view gains `captor`, a reference. Decided
   tentatively: open question 10 says when to stop and ask the maintainer instead.
9. **Inputs.** Each takes a `Card`, an `ICardReference` or an `ICardView`, and resolves it by following the
   card, as it treats a card today (D-34): system targets, normalized once in
   `GameSystem.generatePropertiesFromContext` (`core/gameSystem/GameSystem.ts:122-136`), and each system's
   other card-valued properties; `otherThan` (`ZoneAbstract.ts:24`); `isTraitInPlay`, `isAspectInPlay` and
   `isKeywordInPlay`, whose parameter gets that type; `controlsCardWithTrait` (`Player.ts:352`);
   `capturedByFilter`; `highlightCards`; `matchTarget` given as a card; `cloneUnit`,
   `gainNonKeywordAbilitiesFromUnit` and `copyStandardTriggeredAbilities`; `dealDamageSpecific` and
   `defeatSpecific`; the watcher queries and `canAttach`, which take a reference to the current copy today;
   `effectArgs`, `messageArgs` and chat arguments (`MsgArg`, `core/chat/GameChat.ts:17`, takes a
   `GameObject` and no reference). Inputs keep accepting a `Card` for good: the engine builds systems
   directly at about 100 sites outside `GameSystemLibrary.ts` (102 `new …System(` in 56 files), many with
   live cards, such as `DiscardCardsFromHandSystem.ts:164`, `CreateTokenUnitSystem.ts:82` and
   `InPlayCard.ts:628`, and `CardTargetSystem.defaultTargets` returns `[context.source]` (`:185-187`). Their
   resolver is separate from `cardOf`, whose assertion from C8 applies to channel values only. The three
   display maps keyed by uuid (`GrandAdmiralThrawnPatientAndInsightful.ts:86-99`,
   `ThermScissorpunchBoastfulGambler.ts:24-59`, `EliaKaneFalseConvert.ts:23-25`) give way to a
   `displayText(cardCurrent)` callback on `ViewCardSystem` and `LookMoveDeckCardsTopOrBottomSystem`.
10. **The getter.** `ICardStateInternal` (`CardStateGetter.ts:102-122`) keeps `deref` (strict) and
    `forCard`, and gains the card-accepting reads the engine still calls (18 lines call
    `getLastKnownProperties` and 16 `getCurrentProperties`) and `getIdentity(card)`. The base's reference
    gets a generic signature in C6 (a base reference gets base members, a plain reference card members,
    an `any` argument the union), not an `IBaseReference` overload first: placed ahead of the reference
    overload, that would hand an untyped argument the base view, which the reference overload's place
    exists to prevent (`CardStateGetter.ts:47-48`). `CardRef` gets D-28's decoy getters
    ([D-28 in detail](#d-28-in-detail--keeping-the-live-card-out-of-reach), "Mitigation"). From C8,
    `getIdentity` asserts it is given a `Card`, since a reference passed to it builds a key no card has
    (`LkiRegistry.ts:37-39`), and in test runs `toRef` (`CardStateGetter.ts:124-132`) logs each call from
    card code that passes a `Card`, with its file; at the gate it refuses one. (Before C8 every reference
    channel holds a card at run time, so the log could not tell a `Card`-typed expression from a
    reference-typed one; the guard measures that instead.)

About 680 engine lines change, found by the compiler one channel at a time as each is typed. D-28 already
accepted about 86 for `event.card` alone.

#### Card code changes

By treatment (a rule over the census rows, so approximate):

| Treatment | Rows | Of which |
|---|---:|---|
| No edit: the source changes | ~1868 | hand-offs to systems, the getter and engine inputs 932; comparisons between two references 407; array lengths 305; locals, returns, loops and null checks that follow the type 224 |
| Unchanged: `this`'s own members | 617 | watcher fields and the card's own helpers |
| The codemod | ~2839 | the switch 1473; the present switch 291, and 233 comparisons with a candidate or a zone's card; member reads on typed reference channels, by the sweeps and the residue rule, ~842 |
| By hand | ~389 | member reads on `context.target` and `context.targets.<name>`, which stay `any`, ~113; delayed-effect files 107; helper signatures and arguments 76; members the views lack 37; `this` as a card 31; collections that mix channels 21; other 4 |

- **The codemod's new work.** The *present switch* extends `--switch` to zone queries, F2 filters and engine
  callbacks, with D-38's rules: the `…Current` name, `===` and `includes` to `is()` and `isOneOf()`, the
  member renames, and `.ref` where a view enters a collection of references (from C8; see "Before the
  flip"). The *residue rule* runs in C6's typing PR: a member read on an expression typed as a reference
  becomes a getter call (`getCurrentProperties` for presence, `getLastKnownProperties` otherwise). It keys on
  the type, so it reaches what typing reveals, and not `context.target` or `context.targets.<name>`, which
  stay `any` (open question 9): of the 399 reads on untyped receivers the sweep can only report, about 113
  are card members read on those two, and they are by hand in C6.
- **By hand.** The untyped context fields' member reads, found by D-28's rule against direct reads, matched
  by shape ([D-28 in detail](#d-28-in-detail--keeping-the-live-card-out-of-reach), "Two lint rules"),
  which goes on for contexts in C6. The card-keyed Sets (`NuteGunrayPerfectlyLegal.ts:52`,
  `FinalizerMightOfTheFirstOrder.ts:68`, `LetsTalk.ts:95`) hold `event.card` values and are probed with a
  candidate; the switch already turns `has` into `isOneOf()` (`scripts/lki-codemod/switch.ts:11`), which
  gives today's answer before the flip and compares copies after it, and C6 types them
  `Set<ICardReference>`. The members the views lack: in-play ids (11; see "Identity"); the ability lists
  (12) become questions on the current view; `canAttach()` (8) a question that takes a reference; `uuid`
  (3) references as keys; `printedType` and `internalName` view members. `context.ability.card` (4) becomes
  `context.source`. Card code's ~20 lines on zone objects: `discardZone.cards` → `discard`, `deckZone.count`
  → `drawDeck.length`, `zone.name` → `zoneName`, `zone.captor` → `captor`, `baseZone.credits` → a credits
  query on `Player`. The switch's 32 hand fixes.
- **The files the codemod skips** (delayed-effect files, 35 with 130 rows; opted-in cards, 6 with 33) must
  compile at C5 and C6 like the rest. Their reads on those steps' channels are 34 member reads in 25 files
  (31 in 22 delayed-effect files; 3 in `AsajjVentressIWorkAlone.ts:83`, `PoeDameronOneHellOfAPilot.ts:32` and
  `RavagerFinalImperialCommand.ts:50`), converted by hand inside those steps, behavior-neutral (the
  live-only getter still reads the present), each with an `LKI migration, temporary:` note saying phase 4
  reviews which moment the read asks about. Phase 4 then reviews them rather than first converting them.

#### Identity

- References compare with `===`. They are interned per (card, identity), and the intern map survives a
  rollback (D-29), so a reference kept across an undo equals a fresh one.
- Views compare by copy, with `is()` and `isOneOf()`, never with `===`; `viewOf` makes a new view on each
  call.
- **D-11 takes effect at one flip, for every reference channel at once.** A partial flip would compare a
  reference with a card, which is always false, and silently where a side is `any`. About 160 comparisons in
  card code join two channel cards, half of them an event's card against `context.source`. They cannot be
  typed one channel at a time either: `ICardReference` is branded (`core/lki/CardRef.ts:13-15`), so a
  reference compared with a card does not compile (TS2367 for `===`, TS2345 for `includes` and `Set.has`,
  checked with the repository's TypeScript), and about 19 card lines compare the attack's cards with
  `context.source` through typed paths alone (`BoKatanKryzePrincessInExile.ts:32, 53`,
  `CloneDiveTrooper.ts:19`, `DarthVaderVictorSquadronLeader.ts:31`, …). So C6 types the channels card code
  compares with each other in one PR.
- **Before the flip.** Until C8 every reference channel holds the card itself, cast to the reference type,
  while `.ref` and `getIdentity()` make real references. A real reference never equals a channel value, and
  once both are typed as references neither the compiler nor the guard can tell. The card-valued members of
  a view (`parentCard`, `parentUnit`, `upgrades`, `capturedUnits`) are real references as well, so the same
  holds for them. So until C8 card code
  compares copies only with `===` between two channel values, or with `is()` and `isOneOf()` on a view,
  which accept a card, a reference or a view (`core/lki/ViewHelpers.ts:34-51`). It never compares `.ref` or
  `getIdentity()` with a channel value, and never puts `.ref` into a collection that channel values are
  compared with; the present switch's `.ref` into such collections waits for C8's PR. Mon Mothma's
  `getIdentity(context.target)` (`MonMothmaClingingToHope.ts:49`) is right before the flip, since its
  collection holds only real references; C8's PR rewrites it to `context.target`, and `getIdentity` asserts
  a `Card` from then on.
- **In-play ids.** Nine lines tell copies apart by reading a channel value's in-play id (`context.source` in
  `LothalInsurgent.ts:31`, `VanguardAce.ts:30`, `MillenniumFalconLandosPride.ts:29`,
  `AsajjVentressCountDookusAssassin.ts:31`, `AnakinsPodracerSoWizard.ts:28`,
  `KylosTieSilencerRuthlesslyEfficient.ts:30`, `SalvagedBlaster.ts:30`, `LattsRazziDeadlyWhipmaster.ts:37`;
  `adjusterSource` in `GuardianOfTheWhills.ts:35`). Typing the channel (C6) stops them compiling, and before
  the flip no reference comparison tells the copies apart, so C6 keeps each read on the live card through a
  cast, under a site suppression whose note says so; C8's PR rewrites each to one comparison of
  references, and C7 shows whether any answer changes with it. The two on candidates
  (`BarrissOffeeUnassumingApprentice.ts:26`, `UndercoverOperation.ts:28`) are the switch's, and
  `AnakinSkywalkerPrescientPodracer.ts:55` reads the attack's own id, which goes with it in C9.
- Event cards and bases report identity 0 (`core/card/Card.ts:323-330`) until D-8's counters, so for them
  the flip keeps equality per card. The counters are a behavior step of their own, with their own audit
  (open question 11).
- Register §E dissolves after the flip: the 12 card files' hand-rolled in-play-id comparisons, `Attack`'s
  map and id, and the controller special case in `TriggeredAbility.ts:222-226`.

#### Sequencing

Invariants: inputs widen before any channel converts; a channel is typed before it converts; present
channels convert before past ones; the channels card code compares with each other are typed together and
flip together, in one step that changes only `===`; before the flip, card code compares copies only between
channel values or through `is()` and `isOneOf()`; what the getter returns changes only when a card opts in
(phase 4), while C8 changes what `===` between channel cards answers, and C9 what the watchers answer, for
every card at once; a set created during the migration joins `sweptSets.json` in the PR that creates it,
and the guard's findings in the card files a PR changes may not grow; the codemod lives until nothing is
left for it.

Every step but two is behavior-neutral: its exit is the normal suite, the undo suite and
`capture-states --check`, all unchanged. The two are C8, the flip, and C9's watcher keying; each is audited
log-first before it lands. C10 carries one card fix, The Wrong Ride's, in a commit of its own.

| Step | Entry | Work | Exit |
|---|---|---|---|
| **C0. Foundations** | now, beside the sweeps | `EngineCardAccess`, returning the card; `LkiRegistry.refFor`; D-28's decoys on `CardRef`; identity in the four watcher entry kinds and in `DamageDealt`'s targets, and `AttackEntry.targetInPlayId` written; `Attack.isInvolved` and `cardStateWhenInitiated` deleted; `Attack`'s two mutators renamed; the zone filter types declared once; the typed guard in report mode, with CI comparing its findings in the changed card files against the merge base; the `this` fence registered, off | suites unchanged; the guard's counts agree with the census |
| **C1. The switch (D-38)** | as planned: one PR after the sweep of SOR and SHD | as planned: selectors get the candidate's current view; `--switch` over every set (718 files and 32 hand fixes, measured 2026-12-10), its `has` → `isOneOf()` covering the three card-keyed Sets; `lki-candidate-name` and `no-lki-view-identity` on | as planned |
| **C2. The sweeps finish (phase 3)** | C1 | as planned, two sets at a time; `10_SKY` (5 files) is swept with them | every card directory in `sweptSets.json` |
| **C3. Inputs** | none: engine only, may land at any time; needed before C5 and C6 | engine change 9 | each input family accepts a reference, a view, and a former copy's reference, which acts on the physical card as today, and still a `Card`: a spec or a compiled probe per family |
| **C4. Phase 2, widened** | C2 (phase 2 runs after phase 3) | phase 2's items 1-5: item 1 as an accessor for every card field of an event (engine change 4); item 2's arrival step also recording each arrival, a move into a hidden zone included. New item 6: the writers of contexts, attacks and watcher entries through `exposeCard`; the triggered-source rule; the own-moves rule for contexts and `generatedTokens`, derived from the recorded arrivals | phase 2's "done when"; every card field of an event, a context, an attack and a watcher entry is written through `exposeCard`, which C7's checks test |
| **C5. The present switch** | C2, C3 | `Player`, `Game`, zone filters and engine callbacks (`matchCondition` among them) hand out views; the views lose `zone` (tentatively: open question 10 says when to stop and ask the maintainer instead) and gain `captor`; the test harness reads the zone objects; `--switch` extended and run over every set; the skipped files' reads on these channels converted by hand, with notes; the name lints extended. F2's direct read ends here | suites unchanged, with no spec edited; the guard reports no `Card`-typed zone card or callback parameter, and no view compared by `===`, `!==`, `includes`, `indexOf` or `has` |
| **C6. Type the reference channels** | C2, C3, C4; may run beside C5 | First, one engine-only PR per channel (contexts; events; the attack; watchers; the base; the single-card channels `adjusterSource`, the restriction's `source`, `defeatSourceCard`, `generatedTokens`): the engine's reads go through `cardOf` and its getter calls through `ICardStateInternal`, and every engine comparison between channel values is listed for C7. Then one card-facing PR across every set, since card code compares these channels with each other: `ICardFacingEvent` (with `ILastKnownInformation` and the nested sources), the context fields, the attack's cards, watcher entries, `IBaseReference` with the generic getter signature, the single-card channels, and the harness's base read. Card errors go to the residue rule, or by hand: the untyped context fields' reads, the skipped files, the in-play-id reads and the card-valued members compared with a channel value (`AnakinsSkywalkerIllTrySpinning.ts:28`, `GravCharge.ts:18`, `Advantage.ts:44`, `InDebtToCrimsonDawn.ts:21`, …), with the kind checks kept to narrow either (`GuardianOfTheWhills.ts:28`), which stay on the live card through a cast under a site suppression until C8's PR rewrites them. D-28's rule against direct reads goes on for these channels | suites unchanged, with no spec edited; the guard reports no `Card`-typed expression from these channels |
| **C7. The identity audit** | C4, C5, C6 | On a throwaway branch, `exposeCard` returns references and the event and context checks are on. Every comparison in card code between channel values (`===`, `!==`, `includes`, `indexOf`, `has`, and `is()`/`isOneOf()` given a channel value; the census counts 908 compared rows), and every engine comparison C6 listed, the 20 with `event.card` among them, and `Attack.targetIsUnit`'s test of the declared copy, goes through a helper that returns today's answer and logs the site and spec where the copy-aware answer differs. Both suites. Each logged site and each check failure is triaged: (a) a binding the engine got wrong, fixed in C4's writers; (b) a rules-correct change, given a spec that cites the rule and is mutation-verified; (c) a spec asserting the old answer, corrected with the rule cited; (d) card code that relied on the old binding where the new one is right, fixed in the card with a spec. The own-moves rule gets specs for Major Vonreg, Galactic Ambition, Baylan Skoll and Covering the Wing; Qui-Gon Jinn and Purrgil Ultra are known (d)s, which find the move's event by name | every logged site and check failure triaged; the flip's spec and card changes written down |
| **C8. The flip** | C7 | One PR: `exposeCard` and `exposeCardAtIdentity` return interned references; `cardOf` asserts it gets a reference or a view (the inputs' resolver still takes the engine's cards); `getIdentity` asserts a `Card`; `targetIsUnit` tests the declared copy; the event and context checks go on; the `toRef` log starts; the audit's spec and card changes land, with the in-play-id reads, the compared card-valued members kept on the live card in C6 and the kind checks kept with both, and Mon Mothma's `getIdentity(context.target)` rewritten to reference comparisons, and `.ref` allowed into collections of channel values; the opted-in cards' reads are checked against their specs; systems follow the card (D-34) | both suites green with exactly the audit's changes; `capture-states --check` passes, or `--update` changes only what C7 listed; no card field of an event or a context holds a `Card` |
| **C9. Cleanup, and the watchers by identity** | C8 | Behavior-neutral: register §E's engine side (`Attack`'s map and id, with `AnakinSkywalkerPrescientPodracer.ts:55`'s read of it, and `TriggeredAbility.ts:222-226`); `event.cardRef` goes, and the opted-in cards' reads of it become `event.card`; `exposeCard`'s branch from before the flip goes. A behavior step, run log-first as C7 is: the watchers key by identity and `currentCardOf` goes; recorded watcher values, watcher by watcher | suites unchanged apart from the watcher answers C9's log listed, each triaged as in C7 |
| **C10. The `this` fence** | any time after C1; The Great Progenitor's fix waits for C9, under a site suppression until then | `forceteki/no-this-as-card` as an error, with its fixes (see "Exceptions") | suites unchanged, apart from The Wrong Ride's fix and its spec, in a commit of its own |
| **C11. The gate** | C8, C9, C10; the guard reports nothing, and no `LKI migration, temporary:` suppression of it is left; the `toRef` log is empty in both suites | the guard becomes a CI gate for every set; the card-type import ban goes on; the card-facing getter refuses a `Card`; D-28's rule against direct reads goes on for every set | CI green; both suites green under the refusals |
| **C12. The overloads** | C11 | the getter's `Card` overloads go, and the generic signature from C6 serves every reference; `getIdentity(card)` moves to `ICardStateInternal`; `CardCopy` drops `Card`; `cardOf` stops accepting a `Card`; the notes are rewritten. Inputs keep accepting the engine's cards | it compiles; both suites green |
| **C13. The codemod is deleted** | the migration is complete: C12, or phase 4's end (open question 5) | the scripts and their npm scripts (`package.json`), the CI job (`.github/workflows/pullrequest.yml`), `sweptSets.json`, the fixtures, the pointers in `eslint.config.mjs` and in the lint rules (`lki-candidate-name.mjs`, `prefer-exclude-self.mjs`); the texts that name it: `CLAUDE.md`, `.claude/reference/forceteki-dev-guide.md`, `.claude/agents/card-implementer.md`, the guide's link, report pointer, sweep sections ("What the codemod leaves on the live card, for now", "Sweeping a set") and "Coming next" bullets, and the notes in card files that give the codemod as their reason (49 in 41 files at 18151eebc: 40 "the codemod cannot tell" in 32 files, which C5 and C6 remove with their reads, and 9 delayed-effect class notes, reworded if phase 4 has not reached them). The swept-set rules then apply to every set | CI green |

**Against the phases.**

- **Phase 3** is C1 and C2, unchanged, apart from the rule for new sets.
- **Phase 2** is C4. Its items stay. Item 1 makes every card field of an event an accessor. Item 2's arrival
  step rebinds each field that names an arriving card, and records each arrival, a move into a hidden zone
  included, from which a context's cards and a creation event's `generatedTokens` follow their own moves. A
  new item 6 adds the writers of contexts, attacks and watcher entries. Until the flip each binding is the
  card itself, so phase 2 stays invisible to every card.
- **Phase 4** can start after C4, as planned, and its opt-ins resume at scale after C8. Before the flip,
  `context.source`, the attack's cards and the watcher entries name the copy a card is in now, so an
  opted-in card can read a moved card's later copy where it means the earlier one. Phase 4 loses its
  per-card switch from `event.card` to `event.cardRef`: after C8, `event.card` is the bound reference. A card
  that opts in before C8 reads `event.cardRef`, as the seven did, and C9 rewrites those reads. A card that
  reads a watcher's values as of an event opts in after that watcher records them (C9). The delayed-effect
  files' channels are converted by C5 and C6, so phase 4 reviews their reads rather than converting them.
  Phase 4's end (the flag, the legacy structs, the collapsed helpers) and C12 do not wait for each other.

#### When the getter's `Card` overloads go

When no card code can hand the getter a `Card`:

1. No typed channel hands out a `Card` (C5, C6, C8): deleting the overloads compiles.
2. No untyped field holds one (C8): the run-time checks hold across both suites, and the `toRef` log, which
   runs from C8, is empty.
3. The card-facing getter refuses a `Card` at run time (C11), and card files import no card type.
4. `this` is fenced (C10).
5. The engine's callers use `ICardStateInternal` (C6).
6. The base has a typed reference and the generic signature (C6).

`getIdentity(card)` and `CardCopy`'s `Card` go in the same change. Not conditions: every card opting in
(the live-only getter takes references), the end of phase 4, the codemod's deletion, and inputs refusing a
`Card` (the engine still hands systems cards, and the guard and the import ban keep card code from holding
one).

#### Enforcement

1. **The sources.** Every card-facing member returns a reference, a view, a boolean or count, or an engine
   object whose card members do the same.
2. **A typed guard,** `scripts/checkCardTypes.ts`, run as `npm run check-card-types`: ts-morph (already a
   devDependency, `package.json:89`). In `server/game/cards/**` it fails on an expression whose type is a
   `Card` class or contains one (a union, an array, a `Map` or `Set` argument) outside the positions the
   `this` fence allows; on `===`, `!==`, `includes`, `indexOf` or `has` with a view operand; and on a
   member read through a cast to a reference type. A temporary allowance is a comment at the site,
   `// check-card-types-disable-next-line <rule> -- LKI migration, temporary: …`, which is also the
   allowance's note; there is no central list. From C0, CI runs it on the card files a PR changes, at the
   PR and at its merge base, and fails if their findings grow, so no stored baseline is needed; from C11 it
   fails on any finding. It is a script because typed ESLint is off for speed (`eslint.config.mjs:151-158`),
   and it must not import from `scripts/lki-codemod`.
3. **Imports.** In card files, `no-restricted-imports` bans the card type names (`Card`, `IUnitCard`,
   `IInPlayCard`, `IUpgradeCard`, `IBaseCard`, `IPlayableCard`, …), apart from the base classes card classes
   extend. `no-lki-engine-access` (`eslint-rules/no-lki-engine-access.mjs:19-27`) adds `EngineCardAccess`
   and the engine-only names: the zone fields (from C5, once card code's ~20 reads of them are gone),
   `allArenas`, `gameObjectManager`, `getSingleLeader`, `getAllDeckLeaders`, `cardOf`, `exposeCard`, the
   renamed `Attack` mutators; and `card` read on `context.ability`, matched by that shape, since `card`
   alone is the name of `event.card`.
4. **The `this` fence,** `forceteki/no-this-as-card`: `this.<name>` only where the class declares `<name>`,
   never `this` as a value, and no inherited member, `this.game` included. Exempt: the engine hooks listed
   under "Exceptions", by name, and classes that extend an engine class other than the card base classes.
5. **Run-time checks:** D-28's decoys from C0; no `Card` in an event's or a context's card field from C8
   (on in C7's branch first); `getIdentity` refusing a reference from C8; the card-facing getter refusing a
   `Card` from C11.
6. **Name lints,** for the editor: `no-lki-view-identity` and `lki-candidate-name`, extended to the present
   switch's names; D-28's rule against direct reads, for the typed channels and, by shape, for
   `context.target` and `targets`, from C6.
7. **The overloads' removal** (C12), the compiler's proof.

#### Exceptions

Kept:

- **`this`.** The loader wraps the card class, so `this` is the card. It is fenced, not converted.
- **Engine code in card files.** Overrides of the engine's hooks, listed by name: the `isX` flags
  (`isExperience`, `isShield`, `isClone`, `isForceToken`, `isCreditToken`, `isAdvantage`, `isWeakness`),
  `tokenName`, `buildPlayCardActions`, `getAbilityRegistrar`, `getUpgradeHp`, `getUpgradePower`,
  `canAttachTo`, `checkIsAttachable`, `takeControl` and `buildWhenAttackOrDefenseEndsAbilities`
  (`CreditToken.ts:15-28`, `PhantomIiModifiedToDock.ts:18-30`, `Clone.ts:15-19`, `FivesIHaveProof.ts:14`,
  `Advantage.ts:17-25`, …). Every other override is card code: the setup methods,
  `deployActionAbilityProps` (six leaders, such as `AdmiralTrenchChkchkchkchk.ts`) and
  `setupLeaderBackSideAbilities` (`ChancellorPalpatinePlayingBothSides.ts:40`). `FirstLightSmuggleAction`
  (`FirstLightHeadquartersOfTheCrimsonDawn.ts:22, 40`) and `AdvantageAbility` (`Advantage.ts:31`) extend
  engine classes; moving them to the engine's directories, registered through a registrar method, leaves
  card files with card code only.
- **Live engine objects with no last-known information:** `Player`, `Game`, `Attack` and the abilities.
  Their card members convert.
- **A framework context's `source`,** an `OngoingEffectSource`, and the players `context.target` holds
  (`ProfundityWeFight.ts:28`, `VermillionQirasAuctionHouse.ts:48, 56, 58`).
- **The test harness** reads the engine side, as engine code does; specs are not card code.

The fence's fixes: `WingLeader.ts:20` and `ShuttleTydiriumFlyCasual.ts:27` (`card !== this`) take
`excludeSelf: true`; `TheWrongRide.ts:16` (`this.controller.opponent`) reads the opponent from the context,
with a spec; `PoeDameronICanFlyAnything.ts:17` (`this.title` in a title) uses a constant;
`InspiringMentor.ts:15` and `AhsokasLightsabersDontHurtThem.ts:16` (`this.disableWhenDefeatedCheck = true`)
call a registrar method; `TheGreatProgenitorFirstOfTheDrengir.ts:46-47` (`this.getObject`) reads its
watcher's recorded upgrades as references (after C9); the setup-time catalogs (`this.game.playableCardTitles`
on 10 lines, `allNonLeaderCardTitles`, `traitNames`) come from `AbilityHelper`; `VermillionQirasAuctionHouse.ts:78`
(`this.game.getPlayers()`) reads its caller's `context.game`.

Rejected: a getter method that hands card code the card to affect (F7's review, under
[step 3.2](#32--the-codemod)'s "Leave a card expression used as a system target on the live card": it
would reopen live access); hot zone queries kept as cards for speed (allocation is the performance
project's); a card-facing interface implemented by `Player` (a class that returns `Card`s cannot implement
one that returns views, which have `ref` and `is`); inputs refusing a `Card` (the engine's own system calls
pass cards).

#### Risks

1. **The flip is one behavior step for every reference channel.** C6 shrinks it to one function body, and
   C7 lists each comparison that changes before it lands. It cannot be split without mixed comparisons.
   C9's watcher keying is a second, smaller one, audited the same way.
2. **Untyped engine reads.** The compiler cannot see engine code that reads untyped events and targets. The
   decoys turn a member read into an error; a missed `===` cannot be trapped, so the engine comparisons C6
   lists (the 20 with `event.card` among them) and the reads of `target`, `targets` and `costs` (10, 22 and
   19 lines) are reviewed by list, and C7's branch catches the rest.
3. **A comparison with an `any` side, or a real reference before the flip.** The guard catches a view
   operand by its type (C5's exit). `any` on both sides escapes, and after the flip both sides are
   references, which compare correctly. Before the flip a real reference never equals a channel value; the
   rule under "Before the flip" keeps `.ref` and `getIdentity()` away from channel values until C8.
4. **A current view kept past a change of copy** reads the new copy under the old copy's name
   (`CurrentFromCard.ts:28-30`: `isSameCopy()` is always true). Card code rarely keeps one (most of the 126
   `stored` rows are locals), but a delayed closure could. Open question 8.
5. **The bindings** have to be right for every kind of trigger and move: a leader side after its unit
   side's defeat (F1), an arrival (phase 2's rebind), a copied ability, a card the ability moved itself, a
   token put into play. The source rule makes `context.source` depend on the event's binding. C7 checks
   them all.
6. **The engine ripple,** about 680 lines: mechanical, found by the compiler, split per channel.
7. **Watcher values gate opt-ins.** An opted-in card that reads a watcher entry of a former copy asserts
   (`CardStateGetter.ts:248-252`).
8. **The codemod's work grows** (the present switch, the residue rule, the audit's instrument) while it is
   due for deletion. Each new rule gets its fixtures, and all of it goes at C13.
9. **New card code during the migration.** Sets keep arriving (`10_SKY` exists). The rule for new sets and
   the guard's per-PR comparison keep the counts from growing.
10. **Performance,** flagged for the separate memoization project and not addressed here: a string key per
    hand-out (`core/lki/CardRef.ts:51-53`); a view per card on every zone query and ongoing-effect
    recalculation (`DynamicOngoingEffectImpl.ts:58`); watcher entries interned on every `getCurrentValue()`;
    a context field's lookup through its events' arrivals on each read; one more type-checked pass in CI
    for the guard.

Open questions are in the [open decisions table](#open-decisions), numbered as this section cites them.

### The opt-in mechanism

D-24 makes the getter a **setup-time parameter**, so each card receives its own getter instance. The
opt-in is therefore a single flag (D-35), not a type-level switch:

```ts
export default class MyCard extends NonLeaderUnitCard {
    public override readonly usesLkiRegistry = true;
}
```

| | `false` (default) | `true` |
|---|---|---|
| Getter the card's setup receives | `LiveOnlyCardStateGetter` | the registry-backed `CardStateGetter` |
| `getLastKnownProperties(ref)` | the last-known view, **live**; records and identity are ignored, so it cannot throw on a stale reference | the last-known view; consults records; throws for an orphaned reference |
| `getCurrentProperties(ref)` | the current view, **live**, of the card as it is now, whichever identity the reference names; `isSameCopy()` is always true | the current view, **live**, records ignored (D-38); through a reference to a copy that no longer exists, a `CurrentOfFormerCopy`: presence answered as nowhere (not in play, attached, a resource or in an attack, in no zone), `isSameCopy()` false, everything else refused (D-37) |
| `getIdentity(card)` | works | works |
| Behavior | identical to reading the card directly, apart from the known differences listed under phase 3 | new LKI semantics |
| `event.lastKnownInformation` | still available for legacy use | unused |

The flag is `public` because `forCard` reads it from outside the card. Its initializer has run by the
time abilities are set up, because a card's abilities are set up by `initialize()`, which the
auto-initializing wrapper calls after the whole constructor chain. `CloneUnitEffect` and
`CopyStandardTriggeredAbilitiesEffect` run *another* card's setup with the receiving card's registrar,
and pass the getter of the card whose code is running.

Identity survives the transition: once every reference channel holds interned references (D-40's flip,
C8), the `===` comparisons between them keep working as written, and compare copies (D-11). About 160
comparisons in card code join two channel cards (an event's card against `context.source` alone on 80
lines in 72 files), so the channels flip together.

### 0.5 — The per-case migration register

Now maintained as [lki-migration-register.md](./lki-migration-register.md). Summary of what it
tracks:

| Section | Contents |
|---|---|
| A | 29 presence reads of a departed card. Covered by D-37, and listed so step 3.1 can be checked against them |
| B | Known bugs (Dengar's `lki.card` hop, `UseWhenDefeatedSystem:75`, watcher identity/Set issues, the record-key collision, the resource path that writes no record), **B.1** the wrong-copy findings re-evaluated (one confirmed: Maul), **B.2** event-relative reads still on the transitional overload |
| C | Type corrections (`TargetedCostAdjuster.selectedTargets`) |
| D | Code to delete (redundant damage-event LKI, `defendersLastKnownInformation`, the `addLastKnownInformation` flag), the helper collapse, the incomplete flush boundary |
| E | Engine simplifications expected to fall out, listed so the reduction is verified rather than assumed |
| F | Disabled specs documenting cases today's LKI cannot serve, and three that mark where it deliberately does not apply: the exceptions to D-37's default |
| G | Legality gaps from the D-7 audit; **G.1** the departure audit (D-22's scope: the 27 specs that trip it are all test-harness moves); and **G.2** the behavior-delta audit (what the default changes, and the evidence for D-37 to D-39) |
| H | The phase-0 baseline |
| I | The verification log: current baselines, and what each re-check found |

### Remaining non-blocking items

| ID | Item |
|---|---|
| R5 | D-25's "both variants can also be cached per reference" is wrong — the *choice of backing* changes when a footprint is minted, so caching the object would serve live values for a departed card. Cache nothing: the live variant is a pointer wrapper and the captured variant is already materialized. |
| R13 | Superseded by this plan. |

### Deferred investigations

| ID | Question |
|---|---|
| D-2 | On-demand pinning (`pin()`) — only if a card needs a past value for a card still in play |
| D-12 | Which engine internals need *physical-card* identity rather than card identity |

---

## 8. Assets working in our favour

- **4,221 tests across 2,116 spec files.** The success criterion for this refactor is behavior
  preservation, and the regression net is unusually strong.
- **State is already separated from behavior.** `GameObjectBase` keeps mutable state in a
  serializable bag behind `@statePrimitive` / `@stateRef` accessors, so "properties behind
  accessors" is an established pattern here.
- **Custom lint rules already exist** ([eslint-rules/](../eslint-rules)), so lint-level enforcement
  of migration rules is a proven option in this repo.
- **Only one `.card` hop** exists in the entire repo, so the most dangerous existing escape hatch
  is a single-site fix.
