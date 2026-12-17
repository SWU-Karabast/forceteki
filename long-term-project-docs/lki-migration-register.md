# LKI Migration Register

The per-site work list for the LKI migration. Each entry is a site that needs individual review before
its card opts in to the registry (phase 4), and most need a behavior decision rather than a syntax change.

**The phase-3 sweep may rewrite reads in these sites.** Under D-35 a card that has not opted in reads live
state exactly as before. What must not happen without individual review is setting `usesLkiRegistry` on
one of these cards. The exception is delayed effects, which the sweep skips (SC-20).

See [lki-redesign-decisions-and-insights.md](./lki-redesign-decisions-and-insights.md) §7 for the
migration plan, and [lki-redesign-special-cases.md](./lki-redesign-special-cases.md) for the
underlying analysis. Two changes have merged so far:
[#2931](https://github.com/SWU-Karabast/forceteki/pull/2931)
([`49405da2d`](https://github.com/SWU-Karabast/forceteki/commit/49405da2d2bbcef67a4180e4f8ed081cbd33e4cd),
phases 0 and 1) and [#3030](https://github.com/SWU-Karabast/forceteki/pull/3030)
([`19421b9f3`](https://github.com/SWU-Karabast/forceteki/commit/19421b9f3fb6f8dc6250ea814d63fb57c5367b84),
the opt-in flag and a correction pass).

Status values: `pending` · `in-progress` · `done` · `deferred`.

**Since 2026-11-05, §A needs no per-site decisions.** D-37 replaced D-31, so a presence question (is it
in play, is it attached, where is it now) reads the present, and those sites keep today's behavior once
their card opts in. Since D-37's revision on 2026-11-18 a presence question is asked of the current view
(`getCurrentProperties`), the only view that has it, so the codemod maps each of these reads there and
none can be left on the last-known view by mistake: it would not compile. §A still lists them as the
evidence that step 3.1 keeps them that way, which the behavior-delta audit (§G.2) confirmed on 2026-11-16
and again on 2026-11-18.

Every file and line anchor in this document was checked by reading the line it points at, against `main`
at `445792e61` on 2026-11-01 (§I). The anchors added on 2026-11-05 (§A, §B, §E, §F.1 and §G.2) were checked
the same way against `78124942f`, which is `445792e61` plus a commit that changed only documents and
comments. On 2026-11-13 every anchor was re-checked against `0e8206ce1`, the merge of `main` into this
branch, and the drifted ones were moved (§I). They drift: the linked file and the quoted content are the
authority.

---

## A. Presence reads of a card that has left play — covered by D-37

These sites ask a presence question about a card that has just left play: is it still in play, is it
still attached, is it in the discard pile now. Under D-31 a properties object answered every question
about the moment it represented, so a record answered `isInPlay()` as `true` for a unit sitting in the
discard pile, and each of these cards would have changed behavior when it opted in. Under D-37 presence
reads the present: it is only on the current view, which never reads a record, so each keeps today's
behavior and needs no decision. Several are workarounds for a separate rules problem, an ability that
goes on resolving after its source left play, which is tracked as future work.

The first seven were the whole section before the audit. The audit (§G.2) found the other twenty-one on
2026-11-05, and one more, on a card added since, when it was re-run on 2026-11-13. The first four of the
twenty-one had been filed in SC-12 as fizzle hacks for the identity check that D-34 dropped. Seventeen
were not in this register. Ten of those are not mentioned in any of the three documents, and the other
seven appear only in other roles: §3.21's accessor guards, the SC-11 fallbacks, or the record fields in
§B.

Every row is `done`. Step 3.1 was built on 2026-11-16, and the audit, re-run with its getter check
(§G.2), confirmed that the built getter answers 27 of these sites from the present. The suite never
reaches the other two, Rey Skywalker and Millennium Falcon, with the card having left play. They read
`context.source.isInPlay()`, the same member as Poe Dameron's row, which the audit did check.

| Site | Read | Source | Status |
|---|---|---|---|
| [PoeDameronOneHellOfAPilot.ts:29](../server/game/cards/04_JTL/units/PoeDameronOneHellOfAPilot.ts) | `thenCondition: context.source.isInPlay()`, "did Poe survive to be attached?" The canonical example; `PoeDameronOneHellOfAPilot.spec.ts:88` covers the defeated case. Since 2026-11-18 Poe has opted in and asks the current view, `cardStates.getCurrentProperties(context.source).isInPlay()`, so the audit, which instruments `Card` reads, no longer sees the read; the spec does (§I) | before the audit | done |
| [UnrefusableOffer.ts:33](../server/game/cards/02_SHD/upgrades/UnrefusableOffer.ts) | `ifYouDoCondition: context.source.isInPlay()`. Line 23 also asks whether it is in the discard pile or captivity | before the audit | done |
| [ReySkywalker.ts:24](../server/game/cards/07_LAW/units/ReySkywalker.ts) | `context.source.isInPlay() && …`. No spec reaches it with Rey having left play | before the audit | done |
| [MillenniumFalconLandosPride.ts:26](../server/game/cards/02_SHD/units/MillenniumFalconLandosPride.ts) | constant-ability `condition` reading `context.source.isInPlay()`. No spec reaches it with the Falcon having left play | before the audit | done |
| [SneakAttack.ts:31](../server/game/cards/01_SOR/events/SneakAttack.ts) | `ifYouDoCondition: context.events[0].card.isInPlay()` | before the audit | done |
| [LuthenRaelDontYouWantToFightForReal.ts:23,44](../server/game/cards/06_SEC/leaders/LuthenRaelDontYouWantToFightForReal.ts) | `when` reading `event.card.isInPlay() && isAttacking()`; also pinned by `LastKnownInformation.spec.ts` | before the audit | done |
| [PunishingOne.ts:19](../server/game/cards/02_SHD/units/PunishingOne.ts) | `when` reading `event.card.isInPlay() && isUpgraded()`; also pinned by `LastKnownInformation.spec.ts` | before the audit | done |
| [Bothan5NewRepublicPrisonShip.ts:29](../server/game/cards/08_ASH/units/Bothan5NewRepublicPrisonShip.ts) | `context.event.card.zone === context.player.discardZone` | audit; SC-12 | done |
| [DisplayPiece.ts:24](../server/game/cards/07_LAW/events/DisplayPiece.ts) | `ifYouDoContext.target.zoneName === ZoneName.Discard` | audit; SC-12 | done |
| [OldDakaOldestAndWisest.ts:33](../server/game/cards/05_LOF/units/OldDakaOldestAndWisest.ts) | `this.getTarget(thenContext)?.zone === context.player.discardZone` | audit; SC-12 | done |
| [OneMustDestroyToCreate.ts:29](../server/game/cards/08_ASH/events/OneMustDestroyToCreate.ts) | `this.getTarget(thenContext)?.zone === context.player.discardZone` | audit; SC-12 | done |
| [SuperlaserTechnician.ts:19](../server/game/cards/01_SOR/units/SuperlaserTechnician.ts) | `context.source.zoneName === ZoneName.Discard`, in its own When Defeated | audit | done |
| [ExpendableMercenary.ts:19](../server/game/cards/07_LAW/units/ExpendableMercenary.ts) | `context.source.zoneName === ZoneName.Discard`, in its own When Defeated | audit | done |
| [EnterprisingLackeys.ts:26](../server/game/cards/02_SHD/units/EnterprisingLackeys.ts) | `context.source.zoneName === ZoneName.Discard`, in its own When Defeated | audit | done |
| [YodaTricksterInExile.ts:23](../server/game/cards/09_HMW/units/YodaTricksterInExile.ts) | `context.source.zone === context.player.discardZone`, in its own When Defeated | audit | done |
| [BladeOfTalzinAGiftOfShadows.ts:23](../server/game/cards/08_ASH/upgrades/BladeOfTalzinAGiftOfShadows.ts) | `context.source.zoneName === ZoneName.Discard` | audit | done |
| [GeneralGrievousScuttlingToSafety.ts:18](../server/game/cards/06_SEC/units/GeneralGrievousScuttlingToSafety.ts) | `context.source.zoneName === ZoneName.GroundArena`, "is he still there to be returned to hand" | audit | done |
| [SawGerreraBringDownTheEmpire.ts:32](../server/game/cards/07_LAW/leaders/SawGerreraBringDownTheEmpire.ts) | `context.target.zoneName` is an arena, "if this unit survived" | audit | done |
| [KillSwitch.ts:17](../server/game/cards/07_LAW/upgrades/KillSwitch.ts) | `context.source.isInPlay() ? context.source.parentCard : null` | audit; §3.21 | done |
| [PerilousPosition.ts:17](../server/game/cards/03_TWI/upgrades/PerilousPosition.ts) | `context.source.isInPlay() ? context.source.parentCard : null` | audit; §3.21 | done |
| [GravCharge.ts:22](../server/game/cards/08_ASH/upgrades/GravCharge.ts) | `context.source.isAttached() ? context.source.parentCard : null` | audit | done |
| [HanSoloHasHisMoments.ts:24](../server/game/cards/04_JTL/units/HanSoloHasHisMoments.ts) | `context.source.isAttached() ? context.source.parentCard : null` | audit | done |
| [MaceWinduVaapadFormMaster.ts:26](../server/game/cards/03_TWI/leaders/MaceWinduVaapadFormMaster.ts) | `ifYouDoCondition` reading `context.target.isInPlay()` before its damage | audit; §3.21 | done |
| [MirajScintelTheWeakDeserveToKneel.ts:31](../server/game/cards/06_SEC/units/MirajScintelTheWeakDeserveToKneel.ts) | `x.isInPlay()` for each target of an attack | audit; §3.21 | done |
| [DoubleCross.ts:61](../server/game/cards/07_LAW/events/DoubleCross.ts) | `lowerCostUnit?.isInPlay()` in its `then` | audit | done |
| [LattsRazziDeadlyWhipmaster.ts:34](../server/game/cards/07_LAW/units/LattsRazziDeadlyWhipmaster.ts) | `thenContext.source.isInPlay()`, the guard of an SC-11 fallback | audit; SC-12 | done |
| [TheGreatProgenitorFirstOfTheDrengir.ts:44](../server/game/cards/09_HMW/units/TheGreatProgenitorFirstOfTheDrengir.ts) | `context.source.isInPlay()`, the guard of an SC-11 fallback | audit; SC-12 | done |
| [SandoAquaMonster.ts:61](../server/game/cards/09_HMW/units/SandoAquaMonster.ts) | `context.source.isInPlay()`, the guard of a three-way fallback (§E) | audit | done |
| [AsajjVentressBaldAndBeautiful.ts:27](../server/game/cards/09_IC27/leaders/AsajjVentressBaldAndBeautiful.ts) | `thenCondition` reading `context.target?.isInPlay()`, "if the attacker survived" | audit, 2026-11-13 | done |

The SC-11 fallbacks at the end keep working as written, because their guard reads the present. Each can
also collapse to a single read of the record once its card opts in, which is the simplification §E
tracks.

---

## B. Known bugs to fix as part of this work

| Site | Issue | Status |
|---|---|---|
| [DengarTakeYourShot.ts:42](../server/game/cards/07_LAW/units/DengarTakeYourShot.ts) | `event.lastKnownInformation.card.cost` hops through `.card` to the **live** object while the two reads above it use LKI. `cost` *is* captured on the struct, so this is inconsistent. The only such hop in the repo (SC-3). | pending |
| [UseWhenDefeatedSystem.ts:75](../server/game/gameSystems/UseWhenDefeatedSystem.ts) | `generateEvent(event.context, whenDefeatedSource, true)` passes a `Card` in the `additionalProperties` slot. Line 102 passes `{}` correctly. Harmless today because `this.properties` is assigned last and wins. | pending |
| [IStateWatcherLKIEntry](../server/game/core/stateWatcher/StateWatcher.ts) | `upgrades` is stored as `GameObjectId<IUpgradeCard>[]` with **no identity component**, so rehydration yields whatever identity the upgrade is at now rather than the captured one. `CardLeftPlayEntry` gets this right by storing `card` and `inPlayId` separately (D-23). | pending |
| [CardsDefeatedThisPhaseWatcher.ts:134](../server/game/stateWatchers/CardsDefeatedThisPhaseWatcher.ts), [CardsLeftPlayThisPhaseWatcher.ts:112](../server/game/stateWatchers/CardsLeftPlayThisPhaseWatcher.ts) | Store the event's `traits` `Set` **instance** directly into tracked state, so multiple readers share a mutable collection (D-17). | pending |
| `LkiRegistry.buildRecord`, now [buildCardRecord](../server/game/core/lki/CardRecord.ts) | Records for upgrades hold only the base fields: no `parentCard` and no `parentCardController`. Five cards read both off the legacy struct and cannot opt in until the record carries them: [FinnThisIsARescue](../server/game/cards/02_SHD/leaders/FinnThisIsARescue.ts), [RoseTicoDedicatedToTheCause](../server/game/cards/02_SHD/units/RoseTicoDedicatedToTheCause.ts), [SystemShock](../server/game/cards/04_JTL/events/SystemShock.ts), [Reforge](../server/game/cards/08_ASH/events/Reforge.ts) and [BladeOfTalzinAGiftOfShadows](../server/game/cards/08_ASH/upgrades/BladeOfTalzinAGiftOfShadows.ts) (SC-2). Part of the surface work in plan D-36 and phase 4. **Fixed in step 3.1 (2026-11-16):** records are now built by [CardRecord.ts](../server/game/core/lki/CardRecord.ts), which records `parentCard`, `parentUnit` and `parentCardController` for an attached upgrade, pinned by a spec in [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts). The five cards can opt in once they migrate (phase 4). | done |
| [LkiRegistry.commitPending](../server/game/core/lki/LkiRegistry.ts) | A card's leave-play record and its visible → hidden record (R4) share the key `(card, identityId)`, and a later commit replaces an earlier one. So a unit that is defeated and then moved from the discard pile into a hidden zone in the same action loses its leave-play record. Moff Gideon, Remnant Commander returning a unit defeated in the same wipe, or Yoda, Trickster in Exile moving himself to his deck, would do it. A trigger from the defeat that reads the record afterwards gets the discard pile's state: `wasInPlay` is false, so `asInPlay()` throws, and `controller` and `zoneName` are the discard pile's. SC-13's argument that keys cannot collide predates R4. Found by reading the code, not reproduced by a spec. Candidate fix: an identity keeps the first record it gets within an action. **Fixed in step 3.1 (2026-11-16)** with that fix. The spec in [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts) reproduces it: Moff Gideon returns a Death Star Stormtrooper to hand in the action that defeated it, and HK-47's trigger from the defeat must damage the base of the player who controlled the Stormtrooper in play. It fails if the later record replaces the earlier one. | done |
| [ResourceCardSystem](../server/game/gameSystems/ResourceCardSystem.ts) | Writes no record when it moves a card from the discard pile to the resource zone, a visible → hidden move that changes the card's identity. When the card has no record already, as with a unit Spark of Hope resources after it was defeated in an earlier action, a reference bound while it sat in the discard pile is orphaned by the move. The departure assertion (§G.1) checks only moves out of play, so it cannot see this. | pending |

### B.2 Event-relative reads still using the transitional live-`Card` overload

`getLastKnownProperties(Card)` resolves through `getIdentity(card)`, which uses the card's **current**
`identityId`. That is wrong whenever the card has moved on since the event — not only the
leaves-play-twice case, but also a single visible → hidden move, which increments the counter (R4).
The event-bound `event.cardRef` is always correct and should be used instead.

Done in phase 1, where a bound reference already exists: `HelgaitDookuWasAVisionary`,
`TargetedForRemoval` and `HK47ExclamationDieMeatbag` read `event.cardRef`. Each sets
`usesLkiRegistry = true` (D-35), as do the three below.

| Site | Why it is still on the overload | Status |
|---|---|---|
| [CalculatedLethality.ts:47](../server/game/cards/02_SHD/events/CalculatedLethality.ts) | Reads `thenContext.target`, a `Card` handed to a helper. Needs the resolved defeat event's `cardRef`. Low risk today — the read happens in the `then` immediately after the defeat, so nothing can move the card in between. | pending |
| [AsajjVentressIWorkAlone.ts:34,66](../server/game/cards/04_JTL/leaders/AsajjVentressIWorkAlone.ts) | Same shape via `ifYouDoContext.target`, twice, each handed to the `arenaOf` helper that reads it. Same reasoning and same low risk. | pending |
| [RavagerFinalImperialCommand.ts:44,50](../server/game/cards/08_ASH/units/RavagerFinalImperialCommand.ts) | Triggers on `onCardPlayed`, which binds no `cardRef` — only events that record last known information do. The binding cannot simply be added where the event is created: `PlayUnitAction` builds the `PutIntoPlay` and `OnCardPlayed` events while the card is still in hand, and the `PutIntoPlay` handler then moves it into the arena, so an early binding names the identity from before the unit entered play. An earlier attempt to bind it at creation crashed the Ravager spec ("names an identity that no longer exists"). Phase 2 has to bind after the window's events resolve and before its triggers do (SC-14). | pending |

### B.1 Copy identity on the targeting path (SC-18, SC-20)

The question for each row: does an ability that holds a card across a gap act on it later without
checking that it is still the same copy? By `SWU 8.5.4` a unit that left play and returned is a
different unit, so the effect should not apply.

The first version of this table assumed every row was a bug that one generic identity check
(D-6, D-7) would fix. None of that had been reproduced. Measuring each row found one confirmed bug,
one case that is already correct and one that is guarded only against its crash, and the generic
check was not built (D-34).

| Site | Finding | Status |
|---|---|---|
| `server/game/gameSystems/` (all) | No identity check of any kind (`inPlayId`, `identityId`, `getIdentity`). That is not by itself a defect: a check on events would fizzle 23 follow-through events that are correct today (D-34, SC-21). No change planned. | done |
| [Attack.ts:224](../server/game/core/attack/Attack.ts) | The only identity guard in the engine: captures `attackerInPlayId` and a `targetInPlayMap`, then re-checks before applying damage. **It stays.** The plan was to delete it once a generic check landed, and that check is not being built. Since #3133 an attacker can be replaced mid-attack (`Attack.replaceAttacker`), and the guard re-binds `attackerInPlayId` to the new attacker. | done |
| [Commandeer.ts](../server/game/cards/04_JTL/events/Commandeer.ts) | **Correct today.** The engine removes a default-duration delayed effect when its target leaves play (`removeLastingEffects`, #689), so a unit bounced and replayed before regroup is not returned a second time. Pinned by the "leaves play and returns before the regroup phase" spec in [Commandeer.spec.ts](../test/server/cards/04_JTL/events/Commandeer.spec.ts). Mutation-checked: disabling the target-based removal fails it. | done |
| [MaulMasterOfTheShadowCollective.ts:39](../server/game/cards/07_LAW/units/MaulMasterOfTheShadowCollective.ts) | **Confirmed bug.** The "return control" effect is a `WhileSourceInPlay` delayed effect, and `removeLastingEffects` ([OngoingEffectEngine.ts:428](../server/game/core/ongoingEffect/OngoingEffectEngine.ts)) exempts those from the cleanup above. If the stolen unit is bounced and replayed and a different effect then takes control of the new copy, Maul leaving play acts on that new copy. Reproduced by a pending spec in [MaulMasterOfTheShadowCollective.spec.ts](../test/server/cards/07_LAW/units/MaulMasterOfTheShadowCollective.spec.ts) that asserts the correct behavior. **Pre-existing:** that spec fails identically on `20f9e3ebe`, the commit before the LKI merge (#2931) — the exemption itself dates to #689 (Feb 2025), and Maul's card and the `WhenSourceLeavesPlayDelayedEffectSystem` it uses arrived in #2237 (Feb 2026). **Candidate fix, not applied:** drop the exemption. In a trial run without it the spec passed and the full suite stayed green. DJ shares the exemption, so it needs a spec of its own first. | **deferred** — decision 2026-10-23: "We'll do the fix later" |
| [DjBlatantThief.ts:22](../server/game/cards/02_SHD/units/DjBlatantThief.ts) | Same exemption, with a closure-captured `target` for a resource. #2955 guards the crash case — the stolen card is no longer a resource — with an `isResource()` check, which is a zone check rather than an identity check. Whether a replacement copy that is a resource again slips through is **unverified**, and #689's commit message already says DJ "will probably need some additional tests". **Migrate by hand:** the inline comment shows it deliberately wants *live* `exhausted` state at fire time, so a blanket rewrite to recorded reads would break it. | pending |

The regression coverage that already exists for this family is
[MoveBetweenZones.spec.ts](../test/scenarios/ability/MoveBetweenZones.spec.ts): Unrefusable Offer with
Superlaser Technician, and Commandeer with Tobias and Chewbacca.

### B.3 Reading a card in the zone it went to, in the action it left play

Found by the review of 2026-11-17 with probe specs. D-37 answers a characteristic from the record for
the rest of the action a card left play in. That is right for the departure's own triggers, and wrong
for a read of the card where it is now, outside a selector, which D-38 does not reach. No card hits any
of these yet, because none of the cards involved has opted in, and the suite does not exercise them
(§G.2's audit cannot see them for that reason). Each row has a pending spec in
[LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts) that asserts the right answer and
fails today. The plan's step 3.1 proposes a fix for each, and measured the alternative that would fix
all three at once, option (c): it changed 26 other answers in the suite and improved none.

| Finding | Pending spec | What goes wrong | Proposed fix | Status |
|---|---|---|---|---|
| **F1.** A defeated leader unit's leader side keeps the unit's identity, though it enters play as a new copy (SWU 3.4.5, 8.7) | "A leader unit": reads the leader as the leader it has become | For the rest of the action, a read of the leader answers from the unit's record: a ready unit. [GroguCharmingCompanion.ts:35](../server/game/cards/08_ASH/leaders/GroguCharmingCompanion.ts) checks that its leader side is ready, so once it opts in it would offer to deploy again straight after its unit side was defeated | A new identity for the leader side, after checking what keys on identity (watchers comparing `mostRecentInPlayId`, `AbilityLimit`); the unit side's "When Defeated" then reads its own record through the event's reference. Or, narrower, the codemod reads `context.source` as the present inside `setupLeaderSideAbilities` | open |
| **F2.** Card code that filters a zone itself reads a card that just went there from its record | "A pilot": reads a pilot taken from the discard pile as the unit he is there | A pilot defeated with his vehicle reads as an upgrade, not a unit; a stolen unit in its owner's discard pile reads its thief as controller. Exposed: zone helpers' `condition` callbacks and filters over a zone's cards, such as [TheEmperorsLegion.ts](../server/game/cards/01_SOR/events/TheEmperorsLegion.ts)'s | Read the card as it is now: directly for now, and as its current view from D-40's present switch (C5) | settled for now with D-38 (2026-12-03), revised 2026-12-10; interim under D-40 (2026-12-12): card code reads such a card directly, as the card it is now, and the codemod leaves the read as it is. The pending spec asks the getter's last-known view, which still answers from the record by design, so it is rewritten for the present switch (D-40, C5), which hands such a card over as its current view |
| **F3.** First record wins, so a reference bound to a later move of the same identity reads the departure's record | "When a unit leaves play and moves into a hidden zone": reads the card as it was in the discard pile through the reference of the move | The move's own `event.cardRef` answers as the unit was in the arena, with its old controller, where SWU 8.11 makes it the card in the discard pile. The legacy `event.lastKnownInformation` on the same event is right. No card reads it today; a card that opts in and reads a move event's `card`, a reference from D-40's flip, would expose it | A record per event, before such a card opts in | open |

---

## C. Type corrections

| Site | Change | Status |
|---|---|---|
| [TargetedCostAdjuster.ts:51,507](../server/game/core/cost/TargetedCostAdjuster.ts) | `selectedTargets?: Card[]` actually holds LKI structs — line 507 pushes `targetEvent.lastKnownInformation ?? targetEvent.card` — and is read back as `ILastKnownInformation[]` by `CostHelpers.getExploitedUnits` ([CostHelpers.ts:64](../server/game/core/cost/CostHelpers.ts)). Becomes `IUnitProperties[]` (D-26 calls it `IUnitPropertiesRecorded`). The existing code already holds **captured values**, which satisfies requirement 11 — only the declared type is wrong (R11). The declared type was `IUnitCard[]` until `main` changed it to `Card[]`, which is no closer to correct. | pending |

---

## D. Code to delete

| Site | Reason | Status |
|---|---|---|
| [DamageSystem.ts:348-350](../server/game/gameSystems/DamageSystem.ts) | Attaches LKI to every non-base damage event. Sole consumer is [LetsCallItWar.ts:38-39](../server/game/cards/06_SEC/events/LetsCallItWar.ts), which reads only `arena` — correct from either the defeat footprint or a live accessor, so the producer is redundant (R11). | pending |
| [LastKnownInformation.ts:161](../server/game/core/event/LastKnownInformation.ts) | `event.defendersLastKnownInformation` is built but consumed nowhere. | pending |
| `CardTargetSystem.generateEvent`'s `addLastKnownInformation` flag | Exactly two call sites, both in `UseWhenDefeatedSystem` (lines 75, 102). It routes to `addLastKnownInformationNow`, the synchronous variant for synthetic events that never enter a window, which goes with it. Disappears under D-22's universal minting (SC-1). | pending |
| [`addLastKnownInformationToEvent`](../server/game/core/event/LastKnownInformation.ts) | The **non-recording** variant, split out in phase 1 to stop damage events writing records. Its only caller is `DamageSystem`'s attachment above, so it dies with it — leaving `addDepartureRecordToEvent` as the single helper. | pending |
| [`addAttackLastKnownInformationToEvent`](../server/game/core/event/LastKnownInformation.ts) | `defendersLastKnownInformation` has no consumers at all. `attackerLastKnownInformation` has three — [WhistlingBirds](../server/game/cards/08_ASH/upgrades/WhistlingBirds.ts), [KachirhoMilitia](../server/game/cards/08_ASH/units/KachirhoMilitia.ts), [KraganGorrWarbirdCaptain](../server/game/cards/02_SHD/units/KraganGorrWarbirdCaptain.ts) — all reading only `arena` or `controller`, which the registry serves from the attacker's bound reference. Since #3133 an attacker can be replaced mid-attack (`Attack.replaceAttacker`, used by Asajj Ventress, Death From Above), so the attacker at declaration can differ from the attacker at damage and at the end of the attack. Bind the reference when each event is captured, as the legacy struct is captured, never once for the whole attack. | pending |
| `GameEvent.setLastKnownInformation` | The only place `event.cardRef` is set, and it takes the reference together with the legacy struct. Phase 2 binds the reference where an event's `card` is assigned, so this setter stops binding it, and the method goes with the struct in phase 4. | pending |

### D.1 The two-helper split is temporary

Phase 1 had to split `addLastKnownInformationToEvent` because the legacy struct is attached to events
the card **survives** (damage), while a registry record means "this identity is gone". Those two
jobs cannot share a function.

The split does not have to survive the migration, and it collapses the right way round — by deleting
the non-recording side, not by merging the two back together:

| Helper | Today | After migration |
|---|---|---|
| `buildLastKnownInformation` | builds the legacy struct | deleted with `ILastKnownInformation` |
| `addLastKnownInformationToEvent` | legacy struct + ref, no record | **deleted** — its only caller goes (§D above) |
| `addAttackLastKnownInformationToEvent` | attacker/defender structs | deleted; the three consumers read the registry |
| `addLastKnownInformationNow` | synchronous variant, for synthetic events | deleted with the `addLastKnownInformation` flag that is its only caller |
| `GameEvent.setLastKnownInformation` | the only place `event.cardRef` is set | stops binding the reference once phase 2 binds it where `card` is assigned; deleted with the struct |
| `addDepartureRecordToEvent` | legacy struct + ref + record | **the single survivor**, reduced to just recording |

The end state is one helper whose name states the only thing it does. That is also safer than what
exists today: calling the sole remaining helper for an event the card survives is an obvious misuse,
whereas today the general-sounding `addLastKnownInformationToEvent` was the one that silently wrote
records for surviving units.

---

### D.2 Flush boundary is incomplete, and deliberately deferred to phase 2

Phase 1 flushes records between actions (`ActionPhase.queueNextAction`) and at every phase start
(`Phase.startPhase`). Two windows remain uncovered:

- records created by end-of-phase triggers survive through `OnPhaseEnded`
- records created during regroup persist for the rest of regroup

The symptom of over-retention is a card that departed to a **visible** zone — where identity is
preserved and `identityId` does not increment — continuing to report its pre-departure arena state
instead of live discard state. Since D-37 that applies to its characteristics only: presence is asked of
the current view, which always reads the present.

**Deferring this cannot affect any card migrated in phase 1.** All seven read within the same action
as the event that created the record:

| Card | Read point |
|---|---|
| `HelgaitDookuWasAVisionary` | its own When Defeated, same window as the defeat |
| `TargetedForRemoval` | When Defeated on the attached unit, same window |
| `HK47ExclamationDieMeatbag` | `onCardDefeated` trigger, same window |
| `CalculatedLethality` | `then`, immediately after its own defeat effect |
| `AsajjVentressIWorkAlone` | `ifYouDo`, immediately after its own damage effect |
| `RavagerFinalImperialCommand` | `onCardPlayed` trigger, same action as the play |
| `MonMothmaClingingToHope` | no property reads at all — only `getIdentity` identity, served by the intern map, which is never flushed |

Confirmed empirically: with **both** flush sites disabled, the full suite reports only 2 failures,
and both are the lifecycle tests that assert flushing happens. No migrated-card spec, and no card
spec anywhere, is sensitive to flush timing — non-migrated cards read `event.lastKnownInformation`,
which is per-event and unaffected.

The converse also holds: the phase-1 flush points cannot fire *too early* for these cards, because a
phase boundary never falls inside an action.

**Plan.** Phase 2 adds flush points where no trigger can still be pending — the end of the action
phase, and after the phase-start and phase-end windows — each with a spec: a Grogu claim-attack
defeat, and a defeat at regroup start (plan §7, phase 2, item 4).

---

## E. Engine simplifications expected to fall out

Not migration hazards — these should get *simpler*, and are listed so the reduction is verified
rather than assumed.

| Site | Expected outcome |
|---|---|
| [TriggeredAbility.ts:222-223](../server/game/core/ability/TriggeredAbility.ts) | The `if (context.event.card === context.source && context.event.lastKnownInformation)` special case dissolves: reading `controller` through the properties object returns the footprint value automatically. Note this is a high-traffic engine-side ref-vs-`Card` comparison (D-8 constraint 3). |
| [UseWhenDefeatedSystem.ts:67-75](../server/game/gameSystems/UseWhenDefeatedSystem.ts) | The manual event regeneration for an in-play source becomes unnecessary — no footprint exists for an in-play card, so the getter returns a live accessor that reads current stats by construction. Pinned by `LastKnownInformation.spec.ts`. |
| [Attack.ts:22,52,57](../server/game/core/attack/Attack.ts) | `targetInPlayMap` and `attackerInPlayId` are a hand-rolled `(card, identity)` pair. The guard itself stays (§B.1), but it can hold `CardRef`s instead of pairs once references are interned (D-11). |
| The 7 SC-11 hand-rolled live/frozen fallbacks | Collapse to a plain property read. Two are done (`CalculatedLethality`, `AsajjVentressIWorkAlone`); five remain (SC-11). The audit (§G.2) found an eighth: [SandoAquaMonster.ts:60-64](../server/game/cards/09_HMW/units/SandoAquaMonster.ts), whose `sourcePower` is the same three-way fallback through the left-play watcher that Ravager had (SC-19). |
| The ~75 hand-rolled `(card, inPlayId)` comparisons | Collapse to a single `===`. 75 is the phase-0 count; 87 lines mention `inPlayId` today, which includes declarations, so it is not a like-for-like figure. Twelve card files hand-roll it, one line each. |
| The 6 hand-rolled zone-gated accessor ternaries | Identity becomes readable without throwing. Five remain (three state watchers and two in `LastKnownInformation.ts`); `MonMothmaClingingToHope` had the sixth and was migrated in phase 1. |

---

## F. Known-broken cases the refactor should fix

Pending specs that document a case today's mechanism cannot serve. Each is a phase-4 target, and none
passes today.

| Site | Issue | Status |
|---|---|---|
| [LattsRazziDeadlyWhipmaster.spec.ts:148](../test/server/cards/07_LAW/units/LattsRazziDeadlyWhipmaster.spec.ts) | `xit('should read LKI from deck to deal damage from part of her ability')` — a **disabled** test documenting a case today's LKI mechanism cannot serve. The card reads `mostRecentCopy.lastKnownInformation.power` from the `cardsLeftPlayThisPhase` watcher. Re-enable and verify once the registry lands. | pending |
| [Clone.spec.ts:2014](../test/server/cards/03_TWI/units/Clone.spec.ts) | `xit('is treated by Annihilator as having the name of the copied card (LKI)')` — an ability that defeats a Clone and then uses its name must see the name of the card it was copying, not "Clone" (ruling 2025-03-25). | pending |
| [ShadowCasterJustBusiness.spec.ts:247](../test/server/cards/04_JTL/units/ShadowCasterJustBusiness.spec.ts) | `xit('can double a "When Defeated" ability granted to the unit by Grim Valor (LKI)')` — the defeated unit keeps the ability that was granted to it (ruling 2025-04-30). | pending |

### F.1 Boundaries: where LKI deliberately does not apply

Last known information covers the *information* needed to resolve an ability. It does not decide
which abilities or characteristics are active. These pending specs mark that edge, so migrating the
cards around them must not start serving last known information here.

Under D-37 a characteristic of a card that left play during the action defaults to last known
information. So these are the places where a card has to ask for the present explicitly, the exceptions
the default cannot recognize by itself. The audit (§G.2) found no other.

| Site | Rule | Status |
|---|---|---|
| [TargetingComputer.spec.ts:68](../test/server/cards/04_JTL/upgrades/TargetingComputer.spec.ts) | A granted ability is not active from the discard pile while a When Defeated ability resolves (rulings 2025-03-25 and 2025-04-30), so Targeting Computer does not let its controller assign that indirect damage. | pending |
| [Clone.spec.ts:2027](../test/server/cards/03_TWI/units/Clone.spec.ts) | A defeated Clone reverts completely (ruling 2024), so it is not eligible for effects based on traits it had only while it was a copy. Under D-37 a trait read on the defeated Clone returns the copied traits, so the trigger that implements this must read the present explicitly. The review of 2026-11-17 points out that the ruling reads as covering every trait-based defeat trigger, not only this one, and [Bothan5NewRepublicPrisonShip.ts](../server/game/cards/08_ASH/units/Bothan5NewRepublicPrisonShip.ts) already reads the defeated unit's traits from last known information. How this ruling and the Annihilator ruling (a defeated Clone keeps its copied name) fit together is an open rules question | pending |
| [DarthMaulsLightsaber.spec.ts:273](../test/server/cards/05_LOF/upgrades/DarthMaulsLightsaber.spec.ts) | An ability whose source left play before it resolved, asking about the source's *current* attachment, gets the present answer. A Lightsaber defeated by the uniqueness rule is attached to nothing, so its When Played grants no attack (ruling 2025-09-29). The card reads `context.source.parentCard`, a characteristic that D-37 serves from the record, so it must read the present explicitly when it migrates. Since 2026-12-13 the sweep reads the `isAttached()` before it from the current view, which is that explicit read; Vader's Lightsaber and The Mandalorian's Rifle ask the same question and get it the same way. | pending |

---

### G.1 The departure audit — D-22's scope, measured

D-22 says every departure that loses information writes a record. Phase 1 wired records at the seven
capture points the engine already used. To check whether any engine path departs a card without one,
temporarily assert, at the leave-play branch of
[InPlayCard.initializeForCurrentZone](../server/game/core/card/baseClasses/InPlayCard.ts), that a record
exists for the departing identity (the recipe is at the end of this section).

**Result: 27 of 9,690 specs trip it, and all 27 start in test code, not in the engine.** The stack in
each failure names the caller:

| Where the departure comes from | Specs |
|---|---:|
| `PlayerInteractionWrapper.moveCard`, the harness helper that teleports a card | 20 |
| `PlayerInteractionWrapper.setupMoveCard`, the same helper during test setup | 6 |
| A spec calling `card.moveTo('hand')` itself (the `reset()` in `IG2000AssassinsAggressor.spec.ts`) | 1 |

| Transition | Specs |
|---|---:|
| `groundArena -> hand` | 11 |
| `spaceArena -> hand` | 6 |
| `groundArena -> deck` | 5 |
| `groundArena -> discard` | 2 |
| `spaceArena -> discard` | 2 |
| `spaceArena -> deck` | 1 |

The count has been 27 each time it was measured: 27 of 8,506 in phase 0, of 9,633 on `main` at `fa963ecc3`
(2026-10-23), and of 9,690 at `445792e61` (2026-11-01), with the same transitions. Earlier versions of this
section called the arena → hand and deck group an engine coverage gap, and the arena → discard group the
likeliest real bug. Neither was true: every one of them is a harness move.

**What this shows, and what it does not.** No spec in the suite drives an engine path that departs a card
without a record. It does not show that no such path exists, because it only sees paths a spec
exercises. A static audit of the callers of `Card.moveTo` under `server/` has not been done.

**Enabling the assertion.** It cannot be turned on as written, because the harness moves cards without
going through an event window. Either the harness declares its moves as out of the pipeline and the
assertion honors that, or the assertion applies only while an event window is resolving. Neither depends
on the migration phases. Afterwards a failure means a real engine gap, and the count of 27 becomes 0.
[LkiRegistry.hasRecordFor](../server/game/core/lki/LkiRegistry.ts) exists as the hook for it.

**Re-measuring.** After `this.setPendingDefeatEnabled(false);` in the `else` branch of
`initializeForCurrentZone`, add the following, run the normal suite, and count the failures that say
`TEMP-LKI-AUDIT`. The failure list names the specs. Revert it afterwards and rebuild, so `build/` does not
keep the assertion.

```ts
if (wasInPlay && !this.game.lkiRegistry.hasRecordFor(this, this._mostRecentInPlayId)) {
    throw new Error(`TEMP-LKI-AUDIT ${prevZone} -> ${this.zoneName}`);
}
```

### G.2 The behavior-delta audit — what the default changes, measured

**The question.** Suppose every card read cards through the registry. Which reads would give a different
answer from today's, and is the new answer right? This audit answered that, and its results decided
D-37 to D-39.

**Method.** `npm run lki-audit` runs the game specs with
[audit-helper.js](../scripts/lki-audit/audit-helper.js) installed. The helper wraps the characteristic
and presence members of every card class. For each read, *from card code*, of a card that has left play
during the current action, it records the member, the call site, the live value, and the value last
known information would give. That last comes from a snapshot the helper takes at the moment the
registry writes its record. It also records reads of a card whose current identity is tombstoned, and of
a card whose record belongs to an earlier identity. Since step 3.1 the registry keeps no tombstones, so
the helper tracks the identities it would have tombstoned itself, to keep measuring the design before
D-39. [analyze.js](../scripts/lki-audit/analyze.js)
classifies every site and writes `build/lki-audit/analysis.md`. The helper only observes, so the suite
passes with it installed, and [run.js](../scripts/lki-audit/run.js) treats any spec failure as a failed
run. It also refuses to run on a stale `build/` (see the plan's *Environment gotchas*).

`npm run lki-audit -- --self-check` runs three cases with known answers and checks that the audit still
finds them. It was mutation-checked: with the helper's card-code filter broken, all three fail.

**Result, 2026-11-05, on `78124942f`.** 9,012 game specs and 0 failures; 5,027 reads at 234 sites in 118
card files.

| | Before D-37 to D-39 | Under D-37 to D-39 |
|---|---|---|
| The read throws (tombstoned identity) | 55 sites, 41 files | 0: reads the present (D-39) |
| A presence answer changes | 30 sites, 26 files | 0: reads the present (D-37) |
| A selector candidate's answer changes | 2 sites, 1 file | 0: reads the present (D-38) |
| Another characteristic's answer changes | 5 sites, 4 files | the same 5, each correct or without effect |

"Before" means the design as D-21 and D-31 left it, with every card opted in. In 67 card files it would
throw or give a wrong answer.

**Re-run, 2026-11-13, after merging `main` (`0e8206ce1`).** 9,430 game specs and 0 failures; 5,784 reads
at 241 sites in 123 card files. Before D-37 to D-39: 57 throwing sites in 42 files, 31 presence answers
that change in 27 files, the same 2 candidate answers, 69 card files in all. Under D-37 to D-39 the same
five answers change, with the verdicts below. The new sites are all on cards `main` added since, and each
falls in a class the decisions already cover:

- [ObiWanKenobiISenseATrap.ts:40](../server/game/cards/09_IC27/units/ObiWanKenobiISenseATrap.ts): a
  discard-pile selector candidate that left play in an earlier action (D-38).
- [CloneCommanderCodyLoyaltoTheRepublic.ts:20-21](../server/game/cards/09_IC27/units/CloneCommanderCodyLoyaltoTheRepublic.ts):
  a trigger on a unit entering play, read under the identity the unit had before it entered, which had
  left play in an earlier action (D-39).
- [AsajjVentressBaldAndBeautiful.ts:27](../server/game/cards/09_IC27/leaders/AsajjVentressBaldAndBeautiful.ts):
  a presence read, now in §A (D-37).

**The getter check, 2026-11-16, with step 3.1 built.** The audit now also asks the built getter the same
question at each read: `getCurrentProperties` for a selector candidate (D-38), and
`getLastKnownProperties` otherwise. Since D-37's revision (2026-11-18) it asks a presence read of
`getCurrentProperties` too, because only the current view has presence. It checks the answer against D-37 to D-39, as the tables here apply
them: a candidate, a presence read, a card read after its record was flushed, and a card that has become
a new copy must get the live answer, and a characteristic of a card that left play during the action
must get the recorded one. Section H of `analysis.md` reports it, and `run.js` fails if any site
disagrees. Result: 9,435 game specs and 0 failures; 5,836 reads at 241 sites in 123 card files; **238
sites checked, 0 disagree**. The other 3 read identity members (`inPlayId` and the like), which are not
on the properties surface. The before-and-after counts are those of 2026-11-13. A mutation of the getter
makes 11 sites disagree, and `--self-check` includes the getter check (7 sites, 0 disagree).

What the check does not show (the review of 2026-11-17): it compares the getter with the design, not with
the rules, so it cannot flag a site where D-37 itself is wrong (§B.3). Its last known answer comes from a
snapshot taken in the same call that writes the record, so an error in timing or keying that both share
is invisible. For a selector candidate it compares a pass-through with the card it passes through to.
And it counts two failures as agreeing. It is a regression guard for D-37 to D-39 at the sites the
suite reaches.

**Option (c), 2026-11-18.** The review proposed deciding by when a reference was bound: a record answers
only a reference bound before the record was written, and anything else reads the present. To measure
it, the helper stamps every assignment of a context's `source` and `target` and an event's `card`, keeps
every committed record with when it was committed, and answers each read under (c) too. A read counts
as bound when its receiver is written as one of those members and card code reached the card through it
just before, or through a local or helper in the same function. Variant "lineage" lets a copied context,
or a then or ifYouDo step, inherit its parent's binding of the same card. Section I of `analysis.md`
reports where (c) differs from the built getter. Result: 9,443 game specs and 0 failures; 127 sites
that read a characteristic outside a selector checked; (c) differs at **26 sites in 17 card files**, the
same 26 in both variants:

| Reason | Sites | Cards | Verdict |
|---|---:|---|---|
| Orphaned: bound before the card changed identity without a record | 19 | 16 are bound before the card entered play: `onCardPlayed` triggers whose `event.card` was bound while the card was still in a hand or a discard pile (L3-37, Krayt Dragon, Tactical Droid Commander, Fighters for Freedom, Toro Calican, Obi-Wan Kenobi, Colonel Yularen, Luke Skywalker, Grogu, Boba Fett, Insurgent Camp), and the play of a card in Sneak Attack and Unrefusable Offer. 3 follow Superlaser Technician into the resource zone, which writes no record (§B: Unrefusable Offer, and Thrawn twice) | (c) would throw. It needs SC-14's binding after entering play, and a record for every identity change, before it can run |
| Bound after the record | 4 | Grand Admiral Thrawn, How Unfortunate (twice) and Shadow Caster: a Clone's name in a prompt title; Boba Fett, Daimyo | (c) is wrong for the first three: the Annihilator ruling keeps a defeated Clone's copied name. No effect for Boba Fett |
| Bound to an earlier copy | 3 | Baylan Skoll, Enigmatic Master (twice) and A New Adventure: a card returned to hand | (c) is wrong: it answers as the card was in play, and would let the wrong player play it |

F1 to F3 (§B.3) never happen in the suite, so (c) changes 26 answers here and improves none. The plan's
step 3.1 weighs it against the narrower fixes.

**Where it would have thrown** (55 sites in 41 files). Every one reads a card that left play in an earlier
action and kept its identity, so the card was picked up again, legitimately, from the zone it went to:

- 25 selector candidates, mostly from the discard pile: Spark of Hope, Rogue Squadron Skirmisher,
  Salvage, Admiral Trench, Unnatural Life, Maul (Old Master), Street Gang Recruiter, Home One, Grand Moff
  Tarkin, Boga and others.
- 8 trigger conditions in 7 files, on a card being played back from the discard pile or a leader being
  deployed again: Lady Proxima, Agent Kallus, Greef Karga, Leia Organa, Phee Genoa, Insurgent Camp, and
  Cad Bane (He Who Needs No Introduction).
- 16 filters that card code applies to a zone itself, outside any selector: The Emperor's Legion, Osha,
  Rule With Respect, Chancellor Palpatine, Padmé Amidala, Anakin Skywalker, Cassian Andor, Jar Jar Binks,
  Director Krennic, Retaliation, and Kylo's TIE Silencer.
- 6 others. Two are leaders reading themselves on their leader side after their unit side was defeated
  (Grogu, Bail Organa). The rest read a target chosen from the discard pile (Palpatine's Return,
  Psychometry, Consolidation of Power, A Fine Addition).

**Where a presence answer would have flipped** (30 sites in 26 files): the sites in §A. Every one wants
the present.

**Where a selector candidate's answer would have changed:**
[BrainInvaders.ts:20](../server/game/cards/03_TWI/units/BrainInvaders.ts), `card.isLeader() &&
!card.isUpgrade()` read for a candidate that had left play during the action.

**The five sites where the default changes the answer:**

| Site | Read | Live | Last known | Verdict |
|---|---|---|---|---|
| [GrandAdmiralThrawnHowUnfortunate.ts:17,24](../server/game/cards/04_JTL/leaders/GrandAdmiralThrawnHowUnfortunate.ts) | the defeated card's `title`, in two prompt titles | "Clone" | the name of the unit the Clone copied | Last known is right: it covers a Clone's copied name (the Annihilator ruling) |
| [ShadowCasterJustBusiness.ts:17](../server/game/cards/04_JTL/units/ShadowCasterJustBusiness.ts) | the same, in its prompt title | "Clone" | the copied unit's name | Last known is right, as above |
| [LuthenRaelDontYouWantToFightForReal.ts:22](../server/game/cards/06_SEC/leaders/LuthenRaelDontYouWantToFightForReal.ts) | `event.card.isUnit()` in a `when` | false | true | No effect: the same condition reads `isInPlay()`, false under either design |
| [BobaFettDaimyo.ts:20](../server/game/cards/02_SHD/leaders/BobaFettDaimyo.ts) | `event.card.keywords.length > 0` in a `when` | Sentinel | Sentinel, and a Bounty it had been given | No effect: the condition is true either way |

**Cards that became a new copy** (71 sites in 39 files). The card left play during the action and was then
returned to hand or played again, so it now has a new identity, and both designs read it as it is now.
Where the values differed, the present is the right answer, because the text is about the card where it
is now:

- [BaylanSkollEnigmaticMaster.ts:29,31](../server/game/cards/05_LOF/units/BaylanSkollEnigmaticMaster.ts)
  and [ANewAdventure.ts:27](../server/game/cards/02_SHD/events/ANewAdventure.ts) let a card's owner play
  it from hand, so the owner holding it is the player who can.
- [Condemn.ts:23,39](../server/game/cards/06_SEC/upgrades/Condemn.ts) was played again onto a different
  unit, so its attached unit is the new one.
- [QuiGonJinStudentOfTheLivingForce.ts:38](../server/game/cards/05_LOF/leaders/QuiGonJinStudentOfTheLivingForce.ts)
  reads a candidate in hand, the Clone just returned there, whose own cost is the right one.

Abilities that refer back to a bounced card's old values already ask for them through
`lastKnownInformation`, and they migrate to the event's reference.

**Members read on cards that left play during the action**, which sets what a record must hold (D-36):
title, traits, `unique`, cost, `owner`, controller, aspects, keywords, and the type checks `isUnit`,
`isLeader`, `isBase`, `isUpgrade` and `isForceToken`. The record held the title, traits, cost,
controller and type, and step 3.1 added the rest, with every other characteristic on the interface
(2026-11-16).

**Limits.**

- It sees only the paths the specs exercise, and it ran in normal mode, not undo.
- A card that test setup places in a discard pile has no record and no tombstone, so reads of it are not
  counted. The would-throw count is therefore a lower bound: in a real game most such cards left play.
- It compares values. Whether a difference changes the outcome is a judgment, made site by site above.
- Reads through `event.lastKnownInformation` are not reads of a card, so they are outside it. They belong
  to the cards that already ask for last known information explicitly.
- Some specs search a shuffled deck, so a site can appear in one run and not the next.
  [GrievoussWheelBike.ts:23](../server/game/cards/03_TWI/upgrades/GrievoussWheelBike.ts) is reached in
  about a third of the runs of its Triple Dark Raid spec, so totals can differ by one between runs.
- It wraps `Card` members, so it measures card code that reads cards directly. Once the sweep (phase 3)
  routes card code through the getter, the helper has to wrap the properties classes instead.

### G.3 Rough profiling, 2026-11-19 — the CPU cost of LKI, measured and estimated

A maintainer approved this one pass as an exception to the working agreement against performance
measurement (plan, "Working agreements"). Any further pass needs its own approval.

**The question.** Does LKI, as built and as planned, have a major CPU cost? "As built" means everything
on the branch at `6c45b907e`: records, the registry, and the getter that seven opted-in cards read
through. "As planned" means three further changes: the codemod (step 3.2) routes card-code reads through
the getter, D-38's option (a) builds a current view for each selector candidate, and phase 4 sends every
read through the registry-backed getter.

**Workload.** The game test suite, run serially, is the only workload available. Nothing replays real
games yet: the game-notation branches can record games but not replay them, and are not merged. The
suite's games are short and much of its time is test setup, so the shares below leave that setup out
("play"). The suite also never builds client state (`getState`), which production does after every
action, so in real games LKI's share is smaller than here.

**Method.**

- **What runs today, measured.** `node --cpu-prof` (sampling every 0.5 ms) on the branch and on its
  merge base `ee4daabb1`, which is `main` without the branch's commits. A script totalled the samples with
  any LKI frame on the stack: anything in `core/lki/`, and `LastKnownInformation.ts`. The merge-base run
  was about twice as slow across the board, in garbage collection and setup as much as in game code. The
  cause was the machine, probably scanning of the freshly checked-out worktree, not the code, so the two
  runs are compared by share. The legacy struct's code is the same on both, and takes the same share in
  both (0.33% and 0.32%), which suggests the shares compare well.
- **What is planned, estimated.** The cost is the number of card-code reads in the suite times the
  extra cost of one read through the getter.
  - A jasmine helper counted every read of the 57 card members the audit tracks. For one read in 16 it
    looked at the caller, to tell reads written in card code from engine reads.
  - A timing spec measured each read path inside a harness game, over a mixed list of cards so that call
    sites see several classes. It reports the median of five runs.

**Results, as built.**

| Share of CPU time | Branch | Merge base |
|---|---|---|
| All LKI code, of busy time | 0.73% (608 ms of 83.3 s) | 0.50% |
| All LKI code, of play | 1.05% | 0.74% |
| Building records | 0.28% | 0.06% |
| The legacy `event.lastKnownInformation` struct | 0.32% | 0.33% |
| Registry bookkeeping (commit, flush, identity) | 0.04% | 0.05% |
| Reads through the getter (seven opted-in cards) | 0.03% | 0.02% |
| Other LKI code | 0.06% | 0.05% |

Step 3.1's fuller record raised the cost of building records from 0.06% to 0.28% of busy time. The legacy
struct predates this work, and phase 4 removes it.

**Results, for the estimate.**

- **Reads.** The suite read the tracked members 300 million times. About 554,000 of those reads, 0.18%,
  were written in card code, and about half of them in selector callbacks. The rest are the engine's own
  reads, which the codemod does not touch.
- **Cost of one read** (nanoseconds):

  | Path | `title` | `isUnit()` | `controller` | `hasSomeTrait()` |
  |---|---|---|---|---|
  | Direct, on the `Card` | 19 | 13 | 20 | 84 |
  | Live-only getter | 202 | 175 | 208 | 290 |
  | Registry-backed getter | 204 | 175 | 202 | 287 |

  - The getter adds about 180 ns per read. About 56 ns of that is `getIdentity` finding the card's
    reference: a read from a reference instead of a card costs 85 ns. The rest is the view object.
  - A current view costs 160–190 ns per read.
  - Reading a recorded characteristic is cheaper than reading the live card: 88 against 171 ns for
    `title`, and 160 against 991 ns for `power`.
- **Estimate.**
  - **The codemod** adds about 554,000 × 180 ns ≈ 0.1 s to the suite's 56.7 s of play, 0.2%. Doubling it,
    for members the count does not track, makes 0.4%.
  - **D-38's option (a)** builds one view per candidate rather than one per read, so it costs no more
    than that.
  - **Phase 4** adds nothing measurable per read, because the two getters cost the same. It also removes
    the legacy struct, 0.47% of play.

**Conclusion.** LKI has no major CPU cost. As built, it takes about 1% of game-play CPU in the suite, and
half of that is the legacy struct. The planned work adds a few tenths of a percent at most, and phase 4
then removes the legacy struct, so the total ends up near where it is today. Once step 3.2 lands, and
again in phase 4, a re-profile would replace the estimate with a measurement. Each needs a maintainer's
approval.

---

## G. Legality gaps to close before card implementations rely on fizzling

Found by the D-7 systems audit. Card-side checks are currently doing the framework's job.

| Site | Gap | Status |
|---|---|---|
| `GameSystem.canAffectInternal` | Base implementation is only `return this.isTargetTypeValid(target)`, so any system that does not override it accepts a target in **any zone**. | pending |
| [CaptureSystem.ts:33-39](../server/game/gameSystems/CaptureSystem.ts) | With `fromOutOfPlay: true` it checks only `card.isUnit()`, never that the card is still in the discard. This is why [Bothan5NewRepublicPrisonShip.ts:29](../server/game/cards/08_ASH/units/Bothan5NewRepublicPrisonShip.ts)'s hand-written zone check is load-bearing. | pending |
| Extra card-valued properties | `captor`, `upgrade`, `parentCard`, `attacker`, `leaderPilotCard` are validated inconsistently. These cannot be cleaned up by `properties.target.filter(Boolean)` — a stale one must make the whole system fizzle via `canAffectInternal`. | pending |
| [CardTargetSystem.ts:146-148](../server/game/core/gameSystem/CardTargetSystem.ts) | `generateEvent` does not degrade to "no target": after `filter(Boolean)` the `Contract.assertTrue(target.length === 1, …)` **throws**. | pending |

---

## H. Phase-0 baseline

Established in phase 0, before any production change. The current figures are in §I.

| | |
|---|---|
| Full suite | **8,500 specs, 0 failures**, 9 pre-existing `xit`/`xdescribe` pending |
| LKI characterization | `test/scenarios/lki/LastKnownInformation.spec.ts` — 5 specs, passing under both normal and undo modes |
| Rollback coverage | `undoIt` (used by `npm run test-undo`) runs every assertion, rolls back to the start-of-test snapshot, then **runs it again**. The LKI spec therefore doubles as the D-29 regression guard: a footprint leaking across a rollback would make the second run disagree with the first. No bespoke rollback test is needed. |

**Environment note:** `scripts/build-test.js` never cleans `build/`, so compiled output for deleted
spec files lingers and jasmine keeps loading it. Seven orphaned specs from removed "TwinSuns" work
were breaking every run at module-load time. If a run fails inside a spec that no longer exists in
source, delete the stale `build/test/**` artifact.

---

## I. Verification log

Current figures. §H holds the phase-0 baseline.

**2026-10-23 — `main` at `fa963ecc3`, before the opt-in flag.** A re-evaluation after #2931 merged,
with 22 commits landed since.

- Nothing in the last-known-information machinery moved: `core/lki/`, `GameEvent`, the phase files,
  the snapshot code, `Attack` and all seven migrated cards are unchanged. The commits that did touch
  neighbouring engine code include #3006 (`EventWindow`: contingent and replacement checks), #2997
  (play permissions: `ActionWindow`, Boga and two other SC-12 cards) and the prompt and animation
  work (for example #3002, #3008 and #3009).
- A clean build and a full run: 9,633 specs normal (79 pending) and 8,788 undo (85 pending), 0
  failures. `validate-cards`, `validate-specs` and `eslint --quiet` pass.
- Temporary log-only audits, all reverted: the identity check on events would have fired 23 times
  across the suite (D-34, SC-21); departures that write no record still number 27 (§G.1, later traced
  to test-harness moves — see the 2026-11-01 entry); a probe in
  a Darth Vader sub-window showed the record lifecycle intact.

**2026-10-23 — branch `ammayberry1/lki-part2`, after the opt-in flag (D-35) and the corrections to
this document.**

- `Card.usesLkiRegistry`, `ICardStateInternal.forCard` and `LiveOnlyCardStateGetter` are added, and the
  six card files that read through `getLastKnownProperties` set the flag. That moved lines in those
  files, so the §B.2 anchors changed.
- New specs, each checked by mutation: [LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts) (5),
  the Commandeer replayed-copy spec (1), and a pending spec for the Maul bug (1). For the flag, four
  mutations were tried — everyone gets the registry getter, nobody does, the live-only getter
  consults records, and a clone takes the receiving card's flag — and each fails the specs written
  for it. Disabling Commandeer's target-based cleanup fails its spec. With the `WhileSourceInPlay`
  exemption removed, the Maul spec passes as a normal spec and the full suite stays green; that change
  is **not applied**.
- Maul provenance, measured in a scratch checkout of `20f9e3ebe` (the commit before #2931, with card
  data fetched for that commit by `get-cards`): the pending spec, enabled, fails at the same final
  assertion as on this branch after every earlier expectation passes, and the Commandeer
  replayed-copy spec passes there. So the Maul bug is not a result of the LKI work. The checkout has
  been removed.
- Full gates, all with 0 failures: 9,640 specs normal (80 pending) and 8,795 undo (86 pending), each
  run serially and in the parallel mode CI uses. `tsc --noEmit`, `eslint --quiet`, `validate-cards`
  and `validate-specs` pass.
- Every `file:line` anchor in this document was checked by printing the line it points at. Several had
  drifted, in §A through §E, and were corrected.
- Corrected in this pass because the earlier text did not hold: §B.1 (Commandeer was listed as a bug
  and is correct; Maul was listed as unspecced and is a confirmed bug; DJ is unverified rather than
  broken), §D (`bindCardRef` does not exist; the real mechanism is `GameEvent.setLastKnownInformation`),
  and §G.1 (the attribution of the arena → hand departures was wrong and has been removed).

**2026-11-01 — `main` at `445792e61`, after #3030 merged: the handoff review.** 19 commits had landed
since #3030.

- Nothing in the last-known-information machinery moved. The only change under the paths that matter was
  six lines in `InitiateAttackSystem.ts` (#3029, clean-up of early "for this attack" effects). Fifteen
  card files were added or changed, and none reads the legacy struct or the getter.
- A full run on `445792e61`, serial: 9,690 specs normal (80 pending) and 8,824 undo (86 pending), 0
  failures. The extra specs over the 2026-10-23 figures come from new cards.
- The departure audit (§G.1) was re-run: still 27 of 9,690 specs, and this time each one was traced by its
  call stack. **All 27 come from test code**, so the earlier reading of the count as an engine coverage
  gap was wrong. The temporary assertion was reverted and `build/` rebuilt, and the 16 LKI specs pass.
- The plan was reviewed against the code. The findings are in the plan document: the properties surface
  covers 19 of about 76 members (D-36); several *Decided* rows are not built (*Decided but not built*);
  and §1.1, the decision log and the terminology table now match the code.
- Figures re-measured: 654 card files with selector callbacks (743 occurrences, unchanged from the plan),
  49 card files mentioning `lastKnownInformation`, 25 direct `new GameEvent(` sites in 19 files, and 7
  call sites that bind `event.cardRef` (the plan said 6).

**2026-11-05 — branch `ammayberry1/lki-refactor-3` at `78124942f`: the takeover review and the
behavior-delta audit.** `78124942f` is `445792e61` plus one commit that changed only documents and
comments, so the code measured is the code on `main`.

- **Environment.** `node_modules` did not match the lockfile: zod 4, glob 14 and ts-to-zod 5 were
  installed where 3.x, 13.x and 3.x are locked, so nothing compiled until `npm ci`. The card data was
  stale (`npm run get-cards`). `build/` held 60 compiled files with no source, left from another branch:
  28 cards and 28 specs under `09_IC27` and four non-game files. And `build/test/json` was older than
  `test/json`, because fast builds never refresh it. A first full run failed 59 specs, every one from that
  stale output. After cleaning, 0. The audit runner now checks for both.
- **The finding that started it.** The registry-backed getter keys records by identity. A card that
  leaves play for a visible zone keeps its identity. So for such a card, the record stands in for the
  present for the rest of the action, and the tombstone then makes every later read of it throw. Card
  code asks about cards in exactly that state all the time, for example a unit in a discard pile.
- **Shown with real cards.** The codemod's rewrite and the opt-in flag were applied to two cards and then
  reverted. Superlaser Technician's spec failed 3 of 4: its "is it in my discard pile?" check read the
  arena from the record, so the ability never offered itself. A probe made Moff Gideon, Remnant
  Commander's discard-pile selector throw on a unit defeated in an earlier action. All three of his own
  specs still passed, because their discard piles come from test setup.
- **The behavior-delta audit**, now `npm run lki-audit`: method and results in §G.2. D-37 to D-39 follow
  from it, and so do D-36's answers. The full game suite passes with it installed (9,012 specs, 0
  failures). Its self-check was mutation-checked.
- **Changed in this pass:** §A (covered by D-37, with 21 sites added), §B (two rows: the record-key
  collision and the resource path), §E (Sando Aqua Monster's fallback), §F.1 (Darth Maul's Lightsaber, and
  a note on Clone), and §G.2 (new).

**2026-11-13 — branch `ammayberry1/lki-refactor-3` after merging `main` (`0e8206ce1`).** 99 commits had
landed on `main` since `445792e61`.

- **The merge.** It had one conflict, in `package.json`'s scripts, resolved by keeping both sides. On a
  clean build the merged tree passes 10,341 specs in normal mode and 9,241 in undo mode, with 0 failures.
  `eslint --quiet`, `validate-cards`, `validate-specs`, CI's new `capture-states -- --check` gate and
  `npm run lki-audit -- --self-check` all pass.
- **The last-known-information machinery did not move.** `core/lki/`, `LastKnownInformation.ts`,
  `GameEvent.ts` and the phases that flush are unchanged.
- **Engine changes near it:**
  - #3113 fixed `EventWindow`'s event sort. Its one-argument comparator had left the order events
    resolve in effectively arbitrary. Records are committed in that loop, one event at a time, and no
    spec changed result.
  - #3133 added `Attack.replaceAttacker`. The identity guard re-binds to the new attacker (§B.1), and the
    attack's last known information has to be bound per event (§D).
  - `TriggeredAbility.isActiveForEvents` now marks a trigger as missed when its ability is inactive on
    the first pass, so the second pass cannot revive it. That settles the activity half of SC-10's
    double evaluation. Trigger conditions that read live state are unchanged.
  - #3167 added `defeated.isInPlay()` to HK-47's trigger condition, a guard use in D-31's sense. Step 3.1
    renames it with the others.
- **The audit, re-run** (§G.2): no new exception, and three new sites, each in a class the decisions
  cover. §A gains Asajj Ventress, Bald and Beautiful.
- **Sizing.** Card `.ts` files went from 2,084 to 2,148, and files with selector callbacks from 654 to
  672. Files reading `lastKnownInformation`, counted as the documents count them (any case), went from 49
  to 50. The new one, Qi'ra, Survivor, reads `lastKnownInformation.upgrades`, a phase-4 target. Files
  using the getter: still 7. No guidance for card implementers mentions last known information yet
  (step 3.4).
- **Anchors.** Every `file:line` anchor in the three documents was compared with its line at
  `445792e61`. Twenty-six lines had drifted, all in `Attack.ts`, `AttackFlow.ts` and
  `TriggeredAbility.ts`, and each anchor now points at the line holding the quoted content. A cosmetic
  change at `InPlayCard.ts:92` needed no move. §6's history quotes are left as they were.

**2026-11-16 — branch `ammayberry1/lki-refactor-3`, step 3.1 built on `d42b6e721`.**

- **What was built:** D-36 to D-39 and the record-key collision fix, item by item as the plan's step 3.1
  lists them. New: `core/lki/CardRecord.ts`, which builds records, and
  [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts) (5 specs). Changed: the
  properties interfaces and both variants, `LkiRegistry` (no tombstones, the first record wins),
  `CardStateGetter` (`getCurrentProperties`), the six migrated cards that read properties, both older LKI
  spec files, and the audit, which gained the getter check (§G.2).
- **Specs that relied on tombstones.** Three asserted a tombstone's message and changed as the plan
  said. Three more used a tombstone as evidence that a record was written (the visible → hidden,
  Chewbacca and damage specs), and now check for the record when the flush runs instead.
- **Gates:** 10,346 specs in normal mode (68 pending) and 9,246 in undo mode (75 pending), 0 failures.
  The 5 extra specs over 2026-11-13 are the new file. `tsc`, `eslint --quiet`, `validate-cards`,
  `validate-specs` and `capture-states -- --check` pass.
- **Mutation checks**, each run and reverted, each failing the spec written for it: the last record
  wins, `zoneName` read from the record, `getCurrentProperties` consulting records, the upgrade's parent
  not recorded, `arena` read live, tombstones restored, no record for a visible → hidden move, a record
  written at creation, a record for damage, and the getter check against a broken getter (11 sites
  disagree).
- **The audit** (§G.2): 9,435 game specs, 0 failures; 238 sites checked, none disagrees. `--self-check`
  passes, getter check included. §A is `done`, and §B's two record rows are fixed.
- **The D-38 spike:** both mechanisms on three cards, compiled and reverted. The results and the
  recommendation are in the plan's step 3.1, item 6. A maintainer confirms the choice before step 3.2.
- **Anchors.** The edits moved lines in Asajj Ventress, I Work Alone and in `LastKnownInformation.ts`,
  and changed the content at Ravager's anchors. The anchors into every changed file were re-checked, and
  the moved ones updated (§B.2, §D, SC-11). Two anchors in the plan's step 3.1, item 5, pointed at
  tombstone assertions that no longer exist, so they now name the specs instead.

**2026-11-17 and 2026-11-18 — branch `ammayberry1/lki-refactor-3`, a review of step 3.1 (committed as
`bf8d7cc96`), and its follow-up.**

- **The review.** An independent reviewer read the branch against `main` and ran probe specs, which it
  removed afterwards; it changed nothing in the working tree. Its findings and what became of them are
  in the plan's step 3.1, under "The review".
- **Fixed:**
  - The attack-state presence reads of a recorded view no longer throw.
  - Presence through a reference to an earlier copy answers about that copy.
  - A live view names the card's current identity.
  - Records hold frozen arrays and objects rather than a `Set` and a `Map`.
  - The record swallows only the zone gate's failure, and a Fortify upgrade's `parentUnit` explains itself.
  - Interface documentation corrected (`cost`, `isInPlay()`, `capturedUnits`, attack state on a live view).
- **Specs:** five new ones in [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts):
  - every recorded characteristic, including a keyword another card gave;
  - owner and controller where they differ;
  - presence of an earlier copy;
  - a pilot;
  - a leader unit.

  Also the attack-state reads in the first recorded-view spec, three pending specs for F1 to F3 (§B.3),
  a flush count in `probeRecordAtFlush`, and the live view's identity in
  [LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts).
- **Mutation checks** (fifteen runs), each failing the spec meant to catch it:
  - the attack-state guard, twice;
  - presence of an earlier copy;
  - aspects, keywords, numeric keyword totals, exhausted, owner, an upgrade's parent and the kind checks
    not recorded or recorded wrong;
  - no flush at the action boundary, which the flush count now catches;
  - the live view keeping the stale reference.

  Each pending spec, switched on, fails as its finding describes.
- **Gates:** `npm test` 10,354 specs (71 pending) and `npm run test-undo` 9,254 (78 pending), 0 failures:
  8 specs more than on 2026-11-16, 3 of them pending. `eslint --quiet`, `validate-cards`,
  `validate-specs` and `capture-states -- --check` pass.
- **The audit**, extended to measure option (c) (§G.2): 9,443 game specs, 0 failures. The getter check is
  unchanged at 238 sites and 0 disagreements; (c) differs at 26 sites, improving none. A new module,
  [shared.js](../scripts/lki-audit/shared.js), holds the classification the helper and the analysis share.
  `--self-check` passes, with a new check that (c)'s instrumentation sees reads through a binding.
- **The spike's figures** were re-counted by one stated method (the plan's step 3.1): 822 selector
  callbacks of eight kinds, not 775 of three.
- **Environment.** `build/` held 14 compiled files from another branch (player reports, action timers),
  built on 2026-11-17. The audit's preflight caught them; they were deleted.

**2026-11-18 — branch `ammayberry1/lki-refactor-3`, D-37 revised: two views, one moment each.**

- **Why.** A maintainer's review objected to the single properties object: some members answered from
  the record and others about now, and nothing at a call site said which. The answers were right (§G.2);
  the reading was not. The plan's step 3.1, "Two views, one moment each", has the change, and D-37's row
  the decision.
- **Built:**
  - The last-known view (`ICardProperties`, `getLastKnownProperties`) holds characteristics only. The
    current view (`ICurrentCardProperties`, `getCurrentProperties`) holds the card as it is now, with
    presence. Shared characteristics are declared once and composed into both.
  - The in-play guard is `wasInPlay()` / `asWasInPlay()` on the last-known view and `isInPlay()` /
    `asInPlay()` on the current view.
  - Presence forced through the last-known view fails, on recorded and live backings alike.
  - The registry-backed current view of a copy that no longer exists answers that it is nowhere; the
    live-only getter's current view reads the card as it is now, as reading the card would.
  - Four cards renamed the guard. Poe Dameron, One Hell of a Pilot opted in and asks the current view
    whether he is still in play.
  - The interface declaration of `canHaveActiveAttack()` that 2026-11-17's attack-state fix added is
    gone again: recorded views no longer answer attack state.
  - The audit asks a presence read of the current view, and counts `isResource` as presence.
- **Specs:** in [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts), one spec pins that
  the last-known view has no presence members, at compile time (`@ts-expect-error` on each read) and at
  runtime, on a recorded and a live view. Two pin the current view of a copy that no longer exists, in
  play and in a hidden zone. The existing specs moved their presence reads to the current view, here and
  in [LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts) and
  [LastKnownInformation.spec.ts](../test/scenarios/lki/LastKnownInformation.spec.ts).
- **Mutation checks** (twelve runs), each failing the spec meant to catch it:
  - `isInPlay()` declared on the last-known view: the build fails on an unused `@ts-expect-error`;
  - a recorded view answering `zoneName`, and a live view handed out as last-known answering presence;
  - the current view ignoring that a copy is gone, which fails three specs;
  - the live-only getter's current view keeping a stale reference;
  - Poe asking `getLastKnownProperties(context.source).wasInPlay()`, which his existing spec, defeated by
    attacking with Ambush, catches;
  - `wasInPlay()` wrong on a recorded view and on a live one;
  - a gone copy reporting the physical card's arena, and its attack state, three times.

  Each pending spec for F1 to F3, switched on, still fails as its finding describes.
- **Gates:** `npm test` 10,356 specs (71 pending) and `npm run test-undo` 9,256 (78 pending), 0
  failures: 2 specs more than on 2026-11-18's earlier run, the two new ones. `eslint --quiet`,
  `validate-cards`, `validate-specs` and `capture-states -- --check` pass.
- **The audit:** 9,445 game specs, 0 failures. The getter check: 237 sites, none disagrees. The one
  site fewer than before is Poe's. The audit instruments `Card` reads made from card code, and Poe now
  reads through the getter, so his spec covers the read instead (the Poe mutation above). Option (c)
  is unchanged: 127 sites checked, 26 differ. `--self-check` passes.

**2026-11-19 — branch `ammayberry1/lki-refactor-3`, two fixes from a maintainer's review.**

- **Built** (the plan's step 3.1, "Two fixes from a maintainer's review"):
  - `PlayableOrDeployableCard.canHaveExhaustedState()`, declared on `ICardWithExhaustProperty`, answers
    from the field the zone gate checks. The record builder asks it before reading `exhausted`, in place of
    `readIfEnabled`, which caught the gate's failure and matched its message.
  - New classes, one per view and backing, replace `LiveCardProperties.ts` and
    `RecordedCardProperties.ts`:
    - `LastKnownFromRecord.ts`, `LastKnownFromCard.ts` and `CurrentFromCard.ts`;
    - `ViewFromCard.ts`, the base the two card-backed classes share;
    - `ViewHelpers.ts`, with `narrowView`, `notOfKind` and `refusePresence`.

    The unit and upgrade subclasses and the role flag are gone, and the registry builds the three
    classes directly.
- **Mutation checks** (fourteen runs), each failing the spec meant to catch it:
  - the gate query answering wrongly either way;
  - either last-known class without its presence refusal;
  - the current view ignoring a copy that no longer exists, and that copy's arena, attack and in-play
    answers;
  - the in-play guard wrong on each last-known class;
  - narrowing without its check;
  - the record's kind check;
  - Poe asking the last-known view.

  The open gate showed that an upgrade attached to a unit has no exhausted state either, not only a card
  in the discard pile; the comments say so.
- **Gates:** `npm test` 10,356 specs (71 pending) and `npm run test-undo` 9,256 (78 pending), 0 failures:
  the same counts as before the fixes. `eslint --quiet`, `validate-cards`, `validate-specs` and
  `capture-states -- --check` pass.
- **The audit:** 9,445 game specs, 0 failures; the getter check is unchanged at 237 sites and 0
  disagreements, and `--self-check` passes.
- **Environment.** `build/` again held compiled files from another branch (player reports, action
  timers, socket commands). They failed 109 specs in `npm test`, and the audit refused to run. After
  deleting `build/` and rebuilding, everything passed.

**2026-11-19 — branch `ammayberry1/lki-refactor-3`, the second review's fixes.**

- **Why.** A second rubber-duck review of the branch, after the two fixes above, made ten findings, F1
  to F10 (not this register's §B.3 F1 to F3). A maintainer chose to leave F1 as it is, decided F4, F7 and
  F10, and asked for the rest to be built. The plan's step 3.1, "The second review", has each.
- **Built:**
  - Each view class declares that it implements every kind's interface, and `narrowView` is gone (F2).
  - `buildCardRecord(card, ref)` reads through a `LastKnownFromCard`, into groups typed from the
    characteristic interfaces; `readIfEnabled` is gone (F3).
  - Through a reference, `getCurrentProperties` returns `ICurrentRefProperties`, and for a copy that no
    longer exists, the new `CurrentOfFormerCopy` (F4). Its overload is declared before the `Card` one, so
    an untyped argument gets it.
  - The last-known family is `ILastKnown…`. `LkiRegistry` only stores references and records
    (`getIdentity`, `recordFor`), and each getter builds its views (F5).
  - `hasCost()` narrows to `cost` and `printedCost` (F6).
  - `ICardReference` is the card-facing reference type, on the getter, the card-valued members and
    `GameEvent.cardRef`. The `forceteki/no-lki-engine-access` lint rule covers `server/game/cards/**`
    (F7). Mon Mothma's list is `ICardReference[]`. The plan's step 3.2 records the decision on system
    targets.
  - The audit takes its presence list from the build's `presenceMembers`, and checks at load that every
    member it asks the getter about exists on the views (F8).
  - `isExhaustedEnabledForZone()` and `isActiveAttackEnabledForZone()`, declared on
    `ICardWithExhaustProperty` and `ICardWithDamageProperty` (F9).
  - An upgrade's `parentCard`, `parentUnit` and `parentCardController` sit behind the in-play guard (F10).
  - `asWasInPlay()` is `asInPlay()`; Helgait is updated.
- **Specs** in [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts):
  - the two former-copy specs, rewritten for `CurrentOfFormerCopy`;
  - a new spec for the `cost` and upgrade-parent guards;
  - `@ts-expect-error` checks for `zoneName`, `arena` and `asUnit()` before `isSameCopy()`, the same
    through an untyped `event.cardRef`, `cost` before `hasCost()`, `parentCard` before the in-play guard,
    and `isSameCopy()` / `asSameCopy()` on the last-known view.

  The specs that read through the registry now read through `context.game.cardStates`.
  [LkiOptIn.spec.ts](../test/scenarios/lki/LkiOptIn.spec.ts) pins `isSameCopy()` on both getters.
- **Mutation checks** (thirteen runs), each caught:
  - by a spec:
    - the former copy answering `isSameCopy()` true;
    - the getter never building it;
    - the former copy without its refusals;
    - a live view's `parentCard` read without the in-play check;
    - `cost` read without the `hasCost()` check;
    - the record ignoring the exhaust gate (25 specs fail);
    - the record dropping its unit-in-play group and its upgrade-in-play group (19 and 3 fail).
  - by the compiler:
    - the `Card` overload declared first, caught by the untyped `event.cardRef` check;
    - `zoneName` on `ICurrentRefProperties`;
    - the reference overload typed as the full view;
    - the parent members on the upgrade interface;
    - `cost` on the characteristics.

  Two of the first attempts did not compile, so they tested nothing. They were rewritten to compile.
  Separately, the lint rule flagged all ten violations planted in a throwaway card file (since deleted),
  and the audit refused a mapping to a member the views lack.
- **Gates:** `npm test` 10,357 specs (71 pending) and `npm run test-undo` 9,257 (78 pending), 0 failures:
  one spec more than before, the new guard spec. `tsc`, `eslint --quiet`, `validate-cards`,
  `validate-specs` and `capture-states -- --check` pass.
- **The audit:** 9,446 game specs, 0 failures. The getter check is unchanged at 237 sites and 0
  disagreements. Option (c) is unchanged: 127 sites checked, 26 differ. `--self-check` passes.

**2026-12-12 — branch `ammayberry1/lki-sweep-sor-shd`, presence through a reference.**

- **Why.** Through a reference, the current view answered only `isInPlay()`, `isAttached()` and
  `isResource()` before `isSameCopy()`. Card code gets its events and `context.target` untyped, so a
  zone or attack read of one reached the reference's view, and the sweep asserted the copy still existed
  with `.asSameCopy()` (31 reads on the full dry run) or annotated a callback's parameter `Card`. A copy
  that no longer exists is an object the ability has lost track of (SWU 8.5.4), so it is in no zone and
  no attack: presence has an answer for it. A maintainer approved the change and three decisions with
  it: the attack members answer for every card, `asSameCopy()` is removed, and the change lands on this
  branch (PR #3247).
- **Built:**
  - `ICurrentRefProperties` holds every presence member: `isInPlay()`, `isAttached()`, `isResource()`,
    `zoneName`, `zone`, `isAttacking()`, `isDefending()` and `activeAttack`. `CurrentOfFormerCopy` answers
    them as nowhere (false, or null) and still refuses everything else, which needs `isSameCopy()`.
  - `asSameCopy()` is removed, from the views and from the presence list the audit reads.
  - On the full current view, the attack members answer for every card: false or null for a card that is
    neither a unit in an arena nor a base, where `Card`'s fail. So `getCurrentProperties(context.source)`
    needs no `.asUnit()` before one.
  - The `Card` overload of `getCurrentProperties` is marked `LKI migration, temporary:`. It goes with the
    other card overloads once events and contexts carry references (phase 4, D-28) and selectors hand card
    code views (the switch, D-38). *Since D-40 (2026-12-12):* once no channel hands card code a card, not
    with phase 4.
  - The codemod emits neither `.asSameCopy()` nor the `Card` annotation. The switch lists a read of a
    member the reference's view lacks for a hand fix. Three fixtures changed (UntypedParameter,
    SwitchAttachment, SwitchRelatedCards).
  - SOR and SHD regenerated: 13 `.asUnit()` before an attack member removed in 11 files, and Gideon's
    Light Cruiser reads `zoneName` without `.asSameCopy()`. `lki-codemod-swept` passes.
  - The full dry run: `.asSameCopy()` 31 → 0, `.asUnit()` 39 → 6, card-valued reads left live 7 → 1
    (Jedi Trials), reads rewritten 624 → 630, files changed 414 as before, exclusions unchanged.
- **Specs** in [LkiProperties.spec.ts](../test/scenarios/lki/LkiProperties.spec.ts):
  - the former-copy spec reads every presence member as nowhere, with no check first, and keeps
    `@ts-expect-error` checks for `arena`, `asUnit()` and `hasWhenPlayedAbility()` before `isSameCopy()`,
    and for `arena` through an untyped `event.cardRef`;
  - the hidden-zone spec reads a former copy's `zoneName` as null, and the attack members of a unit in
    hand and of an upgrade as false and null, where the unit's own `isAttacking()` throws;
  - the check that the last-known view has no `asSameCopy()` went with the method.
- **Gates:** `npm run test-parallel` 10,999 specs (68 pending) and the undo suite on the same build
  (`jasmine-undo-parallel`) 9,410 (74 pending), 0 failures. `tsc`, `eslint --quiet`, `validate-cards`,
  `validate-specs`, `capture-states -- --check`, the codemod's fixtures (34 of 34, stable) and
  `lki-codemod-swept` pass.
