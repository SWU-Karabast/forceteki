# LKI migration guide

How card code reads a card once the LKI codemod has swept its set: each case before and after, what the
codemod leaves alone for now, and what changes next. It is short on purpose. The reasons are in the plan,
[lki-redesign-decisions-and-insights.md](./lki-redesign-decisions-and-insights.md) (step 3.2 for the
codemod, D-37 and D-38 for which view a read goes to), and the codemod itself is described in
[scripts/lki-codemod/README.md](../scripts/lki-codemod/README.md).

Comments in card code marked `LKI migration, temporary:` point here. Each marks something left on the old
pattern on purpose, and names the section that says when it goes.

## Where this applies

- **The swept sets** are the folders listed in `LKI_SWEPT_SETS` in `eslint.config.mjs`. The codemod has
  rewritten their reads, and the selector lint rule (`forceteki/lki-read-candidates-now`) is on for them.
  The sets are swept two at a time (see [Sweeping a set](#sweeping-a-set)).
- **New code anywhere** is best written this way: every card already receives `cardStates`, and the
  codemod leaves a read that goes through it alone.
- **Nothing changes in behavior yet.** A card that has not opted in (`usesLkiRegistry`) gets a getter that
  reads the live card, so a read through a view answers as the direct read did, apart from the differences
  under [Values that differ](#values-that-differ). Answers change one card at a time in phase 4, when a
  card opts in.

## The getter

`cardStates` is the third parameter of the setup methods. A helper that reads a card takes it as a
parameter too, and every `this.helper(…)` call passes it on.

```ts
// before
public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
private isFactionUnit(card: Card): boolean {

// after
public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
private isFactionUnit(card: Card, cardStates: ICardStateGetter): boolean {
```

The card itself stays a `Card`. Compare it, and hand it to systems and helpers, as before. Only reading
its members changes.

## Reading a card

### A characteristic: the last-known view, the default

Title, traits, aspects, cost, power, damage, controller and the other characteristics come from
`getLastKnownProperties`. For a card that left play during the current action, that is how it was when it
left (D-37).

```ts
// before
contextTitle: (context) => `${context.source.title} captures ${context.event.card.title}`,
// after
contextTitle: (context) => `${cardStates.getLastKnownProperties(context.source).title} captures ${cardStates.getLastKnownProperties(context.event.card).title}`,
```

### Where a card is: the current view

`zoneName`, `zone`, `isInPlay()`, `isAttached()`, `isResource()`, `isAttacking()`, `isDefending()` and
`activeAttack` are only on `getCurrentProperties`, and answer about now.

```ts
// before
condition: (context) => context.source.zoneName === ZoneName.Discard,
// after
condition: (context) => cardStates.getCurrentProperties(context.source).zoneName === ZoneName.Discard,
```

### A selector's candidate, or a card taken from a zone: the current view

The card a selector callback is asked about (`cardCondition`, `matchTarget`, `attackerCondition` and the
other five), and the parameter of a zone helper's `condition` or of a callback over a zone's cards, is
read with `getCurrentProperties`, every read of it (D-38). The lint rule requires this in swept sets.

```ts
// before
cardCondition: (card) => card.isUnit() && card.cost <= 2,
// after
cardCondition: (card) => {
    const currentCard = cardStates.getCurrentProperties(card);
    return currentCard.isUnit() && currentCard.cost <= 2;
},
```

### Renamed members

| On `Card` | On the views |
|---|---|
| `getPower()` | `power` |
| `getHp()` | `hp` |
| `getPrintedPower()` | `printedPower` |
| `getPrintedHp()` | `printedHp` |
| `getType()` | `type` |

### Narrowing: kind and in play

A view has a unit's members only once it is narrowed to a unit, and the in-play members (`power`, `hp`,
`damage`, `remainingHp`, `exhausted`, `upgrades`, an upgrade's `parentCard`, …) only once it is narrowed to
in play. A kind check such as `isUnit()` narrows a view held in a local. Otherwise `asUnit()`,
`asUpgrade()` and `asInPlay()` assert it, and fail where today's read fails.

```ts
// before
amount: context.source.getPower()
// after
amount: cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().power
```

### Members a card may not have

A read that is `undefined` today on a card without the member is guarded, so it stays `undefined`:
`hasCost()` before `cost`, `canBeDamaged()` before `damage`, `canBeExhausted()` before `exhausted`.

```ts
// before
onCardPlayed: (event, context) => event.player === context.player && event.card.cost <= 3
// after
onCardPlayed: (event, context) => {
    const lastKnownEventCard = event.card ? cardStates.getLastKnownProperties(event.card) : undefined;
    return event.player === context.player && (lastKnownEventCard.hasCost() && lastKnownEventCard.cost <= 3);
}
```

### `isInPlay()` guarding in-play stats becomes `wasInPlay()`

On the last-known view the guard for its own in-play members is `wasInPlay()`. Guarding last-known stats
with the current view's `isInPlay()` would give printed stats for a unit that has just left play.

```ts
// before
amount: context.source.isInPlay() ? context.source.getPower() : 0
// after
const lastKnownSource = cardStates.getLastKnownProperties(context.source);
… amount: lastKnownSource.wasInPlay() ? lastKnownSource.asUnit().asInPlay().power : 0
```

### A card that may be missing

`target?.title` becomes a local made only when the card is there.

```ts
// before
title: `Draw a card for returning ${thenContext.target?.title}`,
// after
const lastKnownTarget = thenContext.target ? cardStates.getLastKnownProperties(thenContext.target) : undefined;
… title: `Draw a card for returning ${lastKnownTarget?.title}`,
```

### Card-valued members: `parentCard`, `parentUnit`, `upgrades`, `capturedUnits`

On the views these are references (`ICardReference`), not cards. A reference has no members of its own,
so each read of one goes through the getter in turn. Read this way only where the value is only read:

```ts
// before
cardCondition: (card, context) => card.isShield() && card.parentCard.controller === context.player,
cardCondition: (card) => card.isUnit() && !card.upgrades.some((upgrade) => upgrade.hasSomeTrait(Trait.Pilot)),
// after
cardCondition: (card, context) => {
    const currentCard = cardStates.getCurrentProperties(card);
    return currentCard.isShield() && cardStates.getLastKnownProperties(currentCard.asUpgrade().asInPlay().parentCard).controller === context.player;
},
cardCondition: (card) => {
    const currentCard = cardStates.getCurrentProperties(card);
    return currentCard.isUnit() && !currentCard.asInPlay().upgrades.some((upgrade) => cardStates.getLastKnownProperties(upgrade).hasSomeTrait(Trait.Pilot));
},
```

Read through: a member of it, `.length`, `.some(…)` or `.every(…)` whose callback only reads members of
its element, `.filter(…).length`, a comparison with `null` or `undefined`, and `!`. Where the value is
used as a card instead, it stays on the live card: see
[Card-valued members used as cards](#card-valued-members-used-as-cards).

### An untyped receiver: `.asSameCopy()`

`event.card` and `context.target` are untyped, so the compiler picks the reference's overload of
`getCurrentProperties`, which only answers `isInPlay()`, `isAttached()` and `isResource()`. For the rest,
`.asSameCopy()` gives the full current view. A card is always its own copy, so it never fails there.

```ts
// before
condition: (context) => context.event.card.zone === context.player.discardZone,
// after
condition: (context) => cardStates.getCurrentProperties(context.event.card).asSameCopy().zone === context.player.discardZone,
```

### Values that differ

- `subtitle` is `null` on the views for a card without one, where the card can answer `undefined`. Compare
  two subtitles read the same way.
- `keywords` is plain data, `{ name, value }`, not keyword instances. `hasSomeKeyword()` and
  `getNumericKeywordTotal()` answer as on `Card`.
- `traits` and `aspects` are read-only. The checks that take them (`hasSomeTrait()` and the rest) accept
  read-only sets and arrays.

## What the codemod leaves on the live card, for now

### Checks kept on the live card

A kind check (`card.isUnit()`, `card.isUpgrade()`, `card.canBeInPlay()`, …) stays on the card when the card
is used after it in a way that needs the narrowing it gives: a card-valued member used as a card, the
card handed to a function that takes the narrowed type, or a member the views do not have (`inPlayId`,
`getTriggeredAbilities()`). On the view, the check would no longer narrow the card, and that use would
not compile. The codemod writes a note above each one:

```ts
// LKI migration, temporary: `card.isUnit()` stays on the live card to narrow it for passing `card` to `wasDefeatedThisPhase()`.
// Phase 4 moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
cardCondition: (card) => card.isUnit() && cardStates.getCurrentProperties(card).asUnit().cost <= 3 && this.cardsDefeatedThisPhaseWatcher.wasDefeatedThisPhase(card),
```

The selector lint rule allows such a check on a candidate when the candidate is used one of those ways in
the same function. New code should not need it: read through the view, and narrow the card only where
something needs a narrowed `Card`.

**Goes when** selector parameters, `context.source` and `event.card` become references (phase 4, R8). A
reference cannot be narrowed this way, so these checks stop compiling and move onto the view, and the
rule's allowance is deleted.

### Card-valued members used as cards

`target: context.source.parentCard`, `card.parentCard === context.source`: systems take cards, and a
reference never equals a card, so these stay on the live card (the plan's F7). So does every card-valued
member read on the same card in the same function. A read of the card such a member gives goes through the
getter like any other: `cardStates.getLastKnownProperties(context.source.parentCard).title`.

**Goes when** systems accept references (phase 2's design). A former copy is then not a legal target.

### Files the codemod skips

- **Cards that create a delayed effect** (`delayedCardEffect`, `delayedPlayerEffect`,
  `whenSourceLeavesPlayDelayedCardEffect`). The effect runs in a later action, and some deliberately read
  live state then (SC-20), so each needs a decision. The codemod writes a note above the class. Their
  selector candidates are fixed by hand in the PR that sweeps their set, since the lint rule requires them;
  everything else is left. **Goes when** phase 4 migrates each by hand.
- **The cards that have opted in** (`usesLkiRegistry = true`), migrated by hand already. Their selector
  candidates are fixed by hand in their set's sweep PR.

### Other reads left on the live card

The codemod's report (`npm run lki-codemod -- --check`, then `build/lki-codemod/report.md`, "Reads left as
they are") lists each one with its reason: a read in `setupStateWatchers` or in an override of an engine
method, which cannot receive `cardStates`; optional chaining it cannot keep; and the few that do not compile
once rewritten. A candidate read among them is flagged by the lint rule, and is fixed by hand in its set's
sweep PR.

## Sweeping a set

Each sweep PR takes two sets (the small ones ride along with a neighbor):

1. `npm run lki-codemod -- --write --sets <set> <set>` rewrites the sets' card files and runs `eslint --fix`
   on them. `--check` does the same in memory and leaves the new text under `build/lki-codemod/preview/`.
2. Add the sets' folders to `LKI_SWEPT_SETS` in `eslint.config.mjs`, then fix by hand each read
   `npx eslint --quiet` flags: candidates in skipped files, and the few the codemod could not rewrite.
3. Verify as the plan's step 3.3 says: the normal and undo suites unchanged, `tsc`, `eslint`,
   `validate-cards`, `validate-specs`, `npm run lki-codemod-test`, and `npm run lki-audit`, whose section J
   lists any read where a view answered differently from the card.

When review changes the codemod, rerun it over the sets already swept, in the same PR. A rerun changes
nothing it did before, so it carries a change that makes it rewrite more. A change to how it rewrites a
read has to regenerate those sets from before their sweep, and redo their hand fixes.

## Coming next

- **Cards opt in one at a time** (phase 4). A card's reads then answer from last known information where
  D-37 says so. Each card moves with its own spec, and switches `event.card` to `event.cardRef` where it
  should.
- **Selector parameters, `context.source` and `event.card` become references** (R8), together, since a
  reference never equals a card. Then the checks kept on the live card move onto the view.
- **Systems accept references**, and card-valued members used as cards go through the view.
- **Ability queries** (`getConstantAbilities()` and the like) get a member or a getter call. The views leave
  abilities out.
- **Delayed-effect cards** are migrated by hand.
- **Direct reads in card code** may get a lint rule of their own (D-28).
