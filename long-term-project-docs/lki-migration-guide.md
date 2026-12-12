# LKI migration guide

How card code reads a card once the LKI codemod has swept its set: each case before and after, what the
codemod leaves alone for now, and what changes next. It is short on purpose. The reasons are in the plan,
[lki-redesign-decisions-and-insights.md](./lki-redesign-decisions-and-insights.md) (step 3.2 for the
codemod, D-37 for which view a read goes to, D-38 for the candidates a selector reads directly), and the
codemod itself is described in [scripts/lki-codemod/README.md](../scripts/lki-codemod/README.md).

Comments in card code marked `LKI migration, temporary:` point here. Each marks something left on the old
pattern on purpose, and names the section that says when it goes.

## Where this applies

- **The swept sets**, whose reads the codemod has rewritten, are so far SOR (`01_SOR`) and SHD
  (`02_SHD`). The sets are swept two at a time (see [Sweeping a set](#sweeping-a-set)), and each sweep
  PR adds its sets here.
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
`activeAttack` are only on `getCurrentProperties`, and answer about now. The attack members need no kind
check first: a card that is neither a unit in an arena nor a base is in no attack.

```ts
// before
condition: (context) => context.source.zoneName === ZoneName.Discard,
// after
condition: (context) => cardStates.getCurrentProperties(context.source).zoneName === ZoneName.Discard,
```

A view kept in a local is named for its card, then its moment, as the codemod names it: `sourceCardLki` for
the last-known view of `context.source`, `sourceCardCurrent` for its current view, and `targetCardLki` for
the last-known view of `context.target`.

### A selector's candidate, or a card taken from a zone: read directly

The card a selector callback is asked about (`cardCondition`, `matchTarget`, `attackerCondition`, a cost
adjuster's `match` and the other five), the card an upgrade's attach condition is asked about
(`context.attachTarget`), a card a multi-select has selected, and a card that card code takes from a zone
itself (the parameter of a zone helper's `condition`, or the element of a callback or a `for … of` loop
over a zone's cards or some of them: the parameter of `filter`, `some` and the like, a `reduce`'s second,
both of a `sort`'s) is read directly, as the card it is now (D-38). So is a helper method's parameter that
every call passes one, or passes the cards, as U-Wing Reinforcement's `costSum(selectedCards.concat(card))`
does. The codemod leaves these reads as they are:

```ts
cardCondition: (card) => card.isUnit() && card.cost <= 2,
registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));
```

A card reached through a candidate (its `parentCard`, its `upgrades`, its attack's target) is not one, and
its reads go through the getter like any other card's:
`cardStates.getLastKnownProperties(card.parentCard).controller`.

Today the candidate is the live `Card`. One PR after the sweep of SOR and SHD hands every selector
callback the candidate's current view instead, named `…Current`, and an attach condition its
`attachTarget`'s, and rewrites every set to match (D-38 in the plan, and [Coming next](#coming-next)).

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
in play. The kind checks narrow a view held in a local: `isUnit()`, `isUpgrade()`, `isBase()`, `isEvent()`
and the narrower ones (`isNonLeaderUnit()`, `isTokenUnit()`, `isShield()`, …), with `isLeaderUnit()`
narrowing to a unit in play, where a leader unit always is. So do `hasCost()`, `canBeDamaged()`,
`canBeExhausted()` and a unit's or an upgrade's in-play check (`isInPlay()` on the current view,
`wasInPlay()` on the last-known one). Otherwise `asUnit()`, `asUpgrade()` and `asInPlay()` assert it, and
fail where today's read fails.

```ts
// before
amount: context.source.getPower()
// after
amount: cardStates.getLastKnownProperties(context.source).asUnit().asInPlay().power
```

So a unit's member read after one of them needs no assertion:
`cardLki.isNonLeaderUnit() && cardLki.cost <= 3`. `isLeader()`, `isToken()`, `isCreditToken()`,
`isForceToken()` and `canBeInPlay()` answer a `boolean` and narrow nothing.

### Members a card may not have

`cost` and `printedCost` exist only on a card with a cost, `damage`, `hp` and `remainingHp` only on a card
that takes damage, and `exhausted` only on a card with a ready state. Today each of those reads is
`undefined` on a card of a kind without the member: a base has no cost, an event takes no damage. A card
typed as a base (`context.player.base`, a player's `base`) is never anything else, so both getters give
it a base's view, whose `damage`, `hp` and `remainingHp` need neither form below.

Around a comparison such as `<=`, which is false with `undefined`, and where only the read's truth matters
(a condition, what a selector answers), the read is guarded and the guard joined with `&&`, so a card of
such a kind still answers false: `hasCost()` before `cost`, `canBeDamaged()` before `damage`, `hp` and
`remainingHp`, `canBeExhausted()` before `exhausted`. On the views, `canBeDamaged()` and `canBeExhausted()`
ask about the view's moment, where `Card`'s ask about the kind only: a unit takes damage only in play, and
has a ready state only in play or as a resource. So the guard also answers false for a unit elsewhere, where
reading the member fails, as reading the card does.

Where the value itself is used (an amount, an argument, a sum), it is asserted instead: `asCosted()`,
`asDamageable()` or `asExhaustable()`, which fails on a card without the member. An `undefined` amount is
a bug handed on, and every such read found so far is on a card that always has the member. The report
lists each one, so that a reader can confirm it.

```ts
// before
onCardPlayed: (event, context) => event.card.cost <= 3 && event.player === context.player
amount: context.event.card.cost,
.filter((p) => p.base.damage >= 15)
// after
onCardPlayed: (event, context) => {
    const cardLki = cardStates.getLastKnownProperties(event.card);
    return (cardLki.hasCost() && cardLki.cost <= 3) && event.player === context.player;
}
amount: cardStates.getLastKnownProperties(context.event.card).asCosted().cost,
.filter((p) => cardStates.getLastKnownProperties(p.base).damage >= 15)
```

### `isInPlay()` guarding in-play members becomes `wasInPlay()`

On the last-known view the guard for its own in-play members (a unit's stats, an upgrade's `parentCard`,
`upgrades`, …) is `wasInPlay()`. Guarding them with the current view's `isInPlay()` would answer that a
unit which has just left play is not in play, so its last-known stats would never be read. On a card that
can only be an upgrade, `isAttached()` is the same guard, since an upgrade is attached exactly while it is
in play. A unit that can be a pilot is also in play unattached, so its `isAttached()` stays the current
view's.

```ts
// before
amount: context.source.isInPlay() ? context.source.getPower() : 0
condition: (context) => context.source.isAttached() && context.source.parentCard.title === 'Darth Vader',
// after
const sourceCardLki = cardStates.getLastKnownProperties(context.source);
… amount: sourceCardLki.wasInPlay() ? sourceCardLki.asUnit().asInPlay().power : 0
condition: (context) => {
    const sourceCardLki = cardStates.getLastKnownProperties(context.source);
    return sourceCardLki.wasInPlay() && cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title === 'Darth Vader';
},
```

Where the function reads none of those members from the last-known view, the check is about where the card
is now, and stays the current view's `isInPlay()` or `isAttached()`.

### A card that may be missing

`event.card`, `context.target` and the like can be missing, and the getter fails on a missing card. So
the local is made only where the function already reads the card every time it runs (outside any branch,
short circuit, loop or nested function, and before any `return`). Elsewhere each read goes through the
getter where it is, and fails only where today's read failed:

```ts
// before
onDamageDealt: (event, context) => event.type === DamageType.Combat && event.card.hasSomeTrait(Trait.Wookiee) && event.card.controller === context.player
// after
onDamageDealt: (event, context) => event.type === DamageType.Combat &&
    cardStates.getLastKnownProperties(event.card).hasSomeTrait(Trait.Wookiee) &&
    cardStates.getLastKnownProperties(event.card).controller === context.player
```

A hand fix then reads the card once (step 4 of [Sweeping a set](#sweeping-a-set)): the condition before the
reads becomes an early return, and the local comes after it, so the getter still runs only where today's
read ran.

```ts
onDamageDealt: (event, context) => {
    if (event.type !== DamageType.Combat) {
        return false;
    }
    const cardLki = cardStates.getLastKnownProperties(event.card);
    return cardLki.hasSomeTrait(Trait.Wookiee) && cardLki.controller === context.player;
}
```

An optional read (`target?.title`), and a guard, which narrows only a local, get a local all the same,
made only when the card is there. A missing card then fails at the guard, where today's read failed.

```ts
// before
title: `Draw a card for returning ${thenContext.target?.title}`,
onCardPlayed: (event, context) => event.player === context.player && event.card.cost <= 3
// after
const targetCardLki = thenContext.target ? cardStates.getLastKnownProperties(thenContext.target) : undefined;
… title: `Draw a card for returning ${targetCardLki?.title}`,
onCardPlayed: (event, context) => {
    const cardLki = event.card ? cardStates.getLastKnownProperties(event.card) : undefined;
    return event.player === context.player && (cardLki.hasCost() && cardLki.cost <= 3);
}
```

### Card-valued members: `parentCard`, `parentUnit`, `upgrades`, `capturedUnits`

On the views these are references (`ICardReference`), not cards. A reference has no members of its own,
so each read of one goes through the getter in turn. Read this way only where the value is only read:

```ts
// before
condition: (context) => context.source.upgrades.filter((upgrade) => upgrade.hasSomeTrait(Trait.Lightsaber)).length >= 2,
// after
condition: (context) => {
    const sourceCardLki = cardStates.getLastKnownProperties(context.source);
    return sourceCardLki.asUnit().asInPlay().upgrades.filter((upgrade) => cardStates.getLastKnownProperties(upgrade).hasSomeTrait(Trait.Lightsaber)).length >= 2;
},
```

Read through: a member of it, `.length`, `.some(…)` or `.every(…)` whose callback only reads members of
its element, `.filter(…).length`, a comparison with `null` or `undefined`, and `!`. Where the value is
used as a card instead, it stays on the live card: see
[Card-valued members used as cards](#card-valued-members-used-as-cards).

The view the member is read on is held in a local wherever the card can have one (`sourceCardLki`
above), so that one getter call does not take another's as its argument.

On a candidate, which is read directly, the member stays as it is, and the card it gives is read through
the getter:

```ts
// before
cardCondition: (card, context) => card.isShield() && card.parentCard.controller === context.player,
// after
cardCondition: (card, context) => card.isShield() && cardStates.getLastKnownProperties(card.parentCard).controller === context.player,
```

### A reference, or an untyped receiver: presence needs no check

`event.card`, `context.target` and a parameter typed `any` are untyped, so the compiler picks the
reference's overload of `getCurrentProperties`, as it will for every card once events and contexts carry
references (phase 4). That view has presence: `isInPlay()`, `isAttached()`, `isResource()`, `zoneName`,
`zone` and the attack members. The reference may name a copy that no longer exists, because the card has
since re-entered play or moved into a hidden zone (SWU 8.5.4). That copy answers as a copy that is
nowhere: not in play, attached or a resource, a `null` zone, and in no attack. An ability that holds it
has lost track of the card, so these are the answers the rules give it.

```ts
// before
playType: context.target.zoneName === ZoneName.Hand ? PlayType.PlayFromHand : PlayType.PlayFromOutOfPlay,
// after
playType: cardStates.getCurrentProperties(context.target).zoneName === ZoneName.Hand ? PlayType.PlayFromHand : PlayType.PlayFromOutOfPlay,
```

A comparison of a former copy's zone is false, and a negated one (`zoneName !== ZoneName.Discard`) is true,
as `!isInPlay()` is. Its `zoneName` is `null`, so hand it on only where `null` is accepted.

Anything else on the current view needs `isSameCopy()` first, which narrows to the full current view. A
characteristic comes from the last-known view anyway.

```ts
const cardNow = cardStates.getCurrentProperties(context.event.cardRef);
if (cardNow.isSameCopy() && cardNow.hasWhenPlayedAbility()) { … }
```

### Values that differ

- `subtitle` is `null` on the views for a card without one, where the card can answer `undefined`. Compare
  two subtitles read the same way.
- `keywords` is plain data, `{ name, value }`, not keyword instances. `hasSomeKeyword()` and
  `getNumericKeywordTotal()` answer as on `Card`.
- `traits` and `aspects` are read-only. The checks that take them (`hasSomeTrait()` and the rest) accept
  read-only sets and arrays.
- `isAttacking()`, `isDefending()` and `activeAttack` answer `false` and `null` for a card in no attack,
  including a unit outside the arenas, where the card's own throw.

## What the codemod leaves on the live card, for now

### Checks kept on the live card

A kind check (`context.source.isUpgrade()`, `card.isUnit()`, `card.canBeInPlay()`, …) stays on the card
when the card is used after it in a way that needs the narrowing it gives: a card-valued member used as a
card, the card handed to a function that takes the narrowed type, or a member the views do not have
(`inPlayId`, `getTriggeredAbilities()`). On the view, the check would no longer narrow the card, and that
use would not compile. The codemod writes a note above each one:

```ts
// LKI migration, temporary: `context.source.isUpgrade()` stays on the live card to narrow it for `context.source.parentCard`.
// Phase 4 moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
shouldCardHaveDamageModification: (card, context) => context.source.isUpgrade() && card === context.source.parentCard && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Boba Fett'
```

A candidate needs none of this: it is read directly, so its checks narrow it as before. In new code,
narrow a card itself only where something needs a narrowed `Card`, and read everything else through the
view.

**Goes when** phase 4 migrates the card: the use the check narrows for then takes a reference or reads a
view, and the check moves onto the view.

### Card-valued members used as cards

`target: context.source.parentCard`, `card === context.source.parentCard`: systems take cards, and a
reference never equals a card, so these stay on the live card (the plan's F7). So does every card-valued
member read on the same card in the same function. A read of the card such a member gives goes through the
getter like any other: `cardStates.getLastKnownProperties(context.source.parentCard).title`. The codemod
writes no note here, so the sweep writes one by hand (step 3 under [Sweeping a set](#sweeping-a-set)):

```ts
// LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
// Phase 2 lets systems take a reference (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
target: context.source.parentCard
```

**Goes when** systems accept references (phase 2's design), for a member handed to a system; a former copy
is then not a legal target. A member compared with a card goes when what it is compared with is a reference
or a view as well (phase 4 and the switch).

### Files the codemod skips

- **Cards that create a delayed effect** (`delayedCardEffect`, `delayedPlayerEffect`,
  `whenSourceLeavesPlayDelayedCardEffect`). The effect runs in a later action, and some deliberately read
  live state then (SC-20), so each needs a decision. The codemod writes a note above the class.
  **Goes when** phase 4 migrates each by hand.
- **The cards that have opted in** (`usesLkiRegistry = true`), migrated by hand already.

### Other reads left on the live card

The codemod writes a note above every other read it leaves, quoting the read as the code below has it and
saying why it stays:

```ts
// LKI migration, temporary: `card.activeAttack?.getSingleTarget().isUnit()` stays on the live card: the rewrite cannot keep its optional chaining.
// Phase 4 moves it onto the view by hand (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
matchTarget: (card, context) => card.isUnit() && card.isAttacking() && card.controller === context.player && card.cost <= 3 && card.activeAttack?.getSingleTarget().isUnit(),
```

(The read left is `isUnit()` on the attack's target, a card that `getSingleTarget()` returns. The other
reads are of the candidate, which is read directly.) The reasons:

- **Optional chaining the rewrite cannot keep**: a `?.` inside the read (`event.card?.parentCard.title`,
  `topCard?.printedCost` where the card cannot have a local), or an optional call. The getter would be
  called on a missing card.
- **The rewrite does not compile here**: the read needs a guard (`hasCost()`, …) but its card cannot have a
  local for the guard to narrow (`(cards[0] as ICardWithCostProperty).cost`), or the view's type does not
  fit where the value goes (`context.target.zoneName` handed on as an arena's name, which the untyped read
  never had checked). The report gives the compiler's error.
- **Out of reach of `cardStates`**: a read in `setupStateWatchers`, which does not receive it, in a
  constructor or property initializer, in a static method, or in an override of an engine method, whose
  parameters the engine fixes.

The codemod's report (`npm run lki-codemod -- --check`, then `build/lki-codemod/report.md`, "Reads left as
they are") lists each one with its reason.

Two more kinds of read stay on the live card, and the sweep writes their notes by hand, in the same form
(step 3 under [Sweeping a set](#sweeping-a-set)):

- **A receiver the codemod cannot type**: a card it does not know is one, such as
  `context.targets.friendlyUnit`, `ifYouDoContext.events[0].card`, `event.parentCard`, an attack's target,
  or the card an ongoing effect hands its callback. The report lists these reads ("Card members read on
  other untyped receivers") among others that are not of cards (`event.type`), which get no note.

  ```ts
  // LKI migration, temporary: `context.targets.friendlyUnit.damage` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
  // Phase 4 moves it onto the view by hand (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
  amount: context.targets.friendlyUnit.damage + 1,
  ```

- **A member the views do not have**: `canAttach()`, `getBountyKeywords()`. Phase 4 gives each a member or
  a getter call, as for the ability queries under [Coming next](#coming-next).

**Goes when** phase 4 migrates the card by hand: a test for the missing card before the read, a type the
view can follow, a getter reached another way, or a member or getter call for what the views leave out.

### The legacy last-known information

`event.lastKnownInformation`, and an attack event's `attackerLastKnownInformation`, are the struct the getter
replaces. The codemod leaves their reads as they are, and the sweep writes a note above each by hand:

```ts
// LKI migration, temporary: `event.lastKnownInformation.type` reads the legacy last-known information, which the getter replaces.
// Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
onCardDefeated: (event, context) => EnumHelpers.isUnit(event.lastKnownInformation.type) && …
```

**Goes when** phase 4 migrates the card (its step 2): the read goes to
`cardStates.getLastKnownProperties(…)`, of the event's `cardRef` where the event has one, and
`lastKnownInformation.arena` becomes `arena`.

### In-play ids compared by hand

`cardPlay.card !== context.source || cardPlay.inPlayId !== context.source.inPlayId` tells two copies of a
card apart by hand, through `inPlayId` or `mostRecentInPlayId`, which the views do not have. The sweep writes
a note above each by hand:

```ts
// LKI migration, temporary: `context.source.inPlayId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
// Phase 4 compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
```

**Goes when** phase 4 migrates the card: a state watcher's entries hold references, and the pair of
comparisons becomes one comparison of references (register §E).

## Sweeping a set

Each sweep PR takes two sets (the small ones ride along with a neighbor):

1. `npm run lki-codemod -- --write --sets <set> <set>` rewrites the sets' card files and runs `eslint --fix`
   on them. `--check` does the same in memory and leaves the new text under `build/lki-codemod/preview/`.
2. Add the sets to the list under [Where this applies](#where-this-applies), and to
   `scripts/lki-codemod/sweptSets.json`, which turns on the lint rules for swept sets there. Then run
   `npx eslint --fix` over the sets' card folders: `forceteki/prefer-exclude-self` moves
   `card !== context.source` in a selector's `cardCondition`, a constant ability's `matchTarget` or an
   attack's `attackerCondition` to `excludeSelf: true` (step 1's `eslint --fix` reached only the files the
   codemod changed, and ran before the sets were on the list). Look over the report's list of members of
   `Card` read on other untyped receivers (`context.targets.friendlyUnit.damage`): the codemod cannot tell
   which of those are cards, so it changes none of them, and step 3 notes those that are. Look over its
   list of reads asserted where today's read is `undefined` (see
   [Members a card may not have](#members-a-card-may-not-have)), and confirm that each card always has the
   member.
3. Write the notes the codemod does not, in its form: above each read of a card on a receiver it cannot
   type, each member the views do not have (both under
   [Other reads left on the live card](#other-reads-left-on-the-live-card)), each card-valued member used
   as a card, each read of [the legacy last-known information](#the-legacy-last-known-information) and
   each [in-play id compared by hand](#in-play-ids-compared-by-hand). Put each above the property or
   statement the read is in, after any comment already there, as the codemod puts its own.
4. Read a card once where the codemod left two getter calls on it in one function. It makes a local only
   for a parameter or a chain of properties from one, and for a card that may be missing only where every
   run of the function reads it (see [A card that may be missing](#a-card-that-may-be-missing)). A hand
   fix makes the others: a loop's variable gets its local at the top of the loop body, and where the reads
   follow a guard, the guard becomes an early return with the local after it, so the getter still runs only
   where the card was read before (Tarfful, and Tobias Beckett and Pre Vizsla with a candidate's check as
   the guard). Where every read of a local starts with the same assertion (`asUnit()`) and one of them runs
   every time the function does, the assertion moves into the local's declaration (Strafing Gunship).
5. Verify as the plan's step 3.3 says: the normal and undo suites unchanged, `tsc`, `eslint`,
   `validate-cards`, `validate-specs`, `npm run lki-codemod-test`, `npm run lki-codemod-swept`, and
   `npm run lki-audit`, whose section J lists any read where a view answered differently from the card.

When review changes the codemod, rerun it over the sets already swept, in the same PR. A rerun changes
nothing it did before, so it carries a change that makes it rewrite more. A change to how it rewrites a
read, or one that makes it rewrite less, has to regenerate those sets from before their sweep, and redo
their hand fixes. CI's `npm run lki-codemod-swept` fails any PR after which the codemod would change a
swept set's file, whether the change is to the codemod, to the engine or to the card.

## Coming next

- **Cards opt in one at a time** (phase 4). A card's reads then answer from last known information where
  D-37 says so. Each card moves with its own spec, and switches `event.card` to `event.cardRef` where it
  should.
- **A selector receives its candidate's current view** (D-38, decided 2026-12-10), in one PR across every
  set before the sweeps resume. The parameter is named for its card and `Current`
  (`cardCondition: (cardCurrent) => cardCurrent.isUnit()`), is compared with `is()` and `isOneOf()`,
  never with `===`, and is handed on as `cardCurrent.ref`. A target resolver, a select cost, `selectCard`,
  a constant ability or an attack that leaves out the ability's own card says `excludeSelf: true`, which
  is checked before `cardCondition`, `matchTarget` or `attackerCondition`. A zone helper's `otherThan: card`
  stays as it is, since it leaves out any card it is given, not only the ability's own. Its related cards
  are references, read through the getter or asked of the view (`parentCardController`, `isAttachedTo()`,
  `isAttachedToBase()`, `hasUpgrade()`, `hasUpgradeWithTrait()`), and its abilities are asked of it too
  (`hasWhenDefeatedAbility()`, `hasWhenPlayedAbility()`, `hasAnyAbility()`). An attach condition's
  `context.attachTarget` becomes the current view of a unit in play or a base in the same PR, keeps its
  name, and changes in the same ways. The codemod's `--switch` mode makes the change, and the lint rules
  `forceteki/lki-candidate-name` and `forceteki/no-lki-view-identity`, registered and off until then, go
  on with it.
- **Systems accept references**, and card-valued members used as cards go through the view.
- **The state watchers key by identity** (phase 4). Their queries take a card or a reference to its current
  copy (`currentCardOf`), and fail for an earlier copy, because they key by card and in-play id. Keyed by
  identity, they answer about an earlier copy too.
- **Ability queries** (`getConstantAbilities()` and the like) get a member or a getter call. The current
  view answers the three questions the selectors ask (`hasWhenDefeatedAbility()`, `hasWhenPlayedAbility()`,
  `hasAnyAbility()`); the last-known view leaves abilities out.
- **Delayed-effect cards** are migrated by hand.
- **Direct reads in card code** may get a lint rule of their own (D-28).
