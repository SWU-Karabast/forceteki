# LKI migration guide

How card code reads a card once the LKI codemod has swept its set: each case before and after, what the
codemod leaves alone for now, and what changes next. It is short on purpose. The reasons are in the plan,
[lki-redesign-decisions-and-insights.md](./lki-redesign-decisions-and-insights.md) (step 3.2 for the
codemod, D-37 for which view a read goes to, D-38 for the candidates a selector reads directly), and the
codemod itself is described in [scripts/lki-codemod/README.md](../scripts/lki-codemod/README.md).

Comments in card code marked `LKI migration, temporary:` point here. Each marks something left on the old
pattern on purpose, and names the section that says when it goes. Each then ends with a line showing
roughly what the code becomes once the migration is complete (`// Final form, roughly: …`), or saying
that this is not known yet, and why (`// Final form: not known yet: …`). That line is a guide, not a
rewrite to apply as it is: nothing type-checks it.

## Where this applies

- **The swept sets**, whose reads the codemod has rewritten, are so far SOR (`01_SOR`) and SHD
  (`02_SHD`). The sets are swept two at a time (see [Sweeping a set](#sweeping-a-set)), and each sweep
  PR adds its sets here.
- **New code anywhere** is best written this way: every card already receives `cardStates`, and the
  codemod leaves a read that goes through it alone.
- **Nothing changes in behavior yet.** A card that has not opted in (`usesLkiRegistry`) gets a getter that
  reads the live card, so a read through a view answers as the direct read did, apart from the differences
  under [Values that differ](#values-that-differ). Answers change one card at a time in phase 4, when a
  card opts in. Separately, at one step of D-40, `===` between two cards the engine hands card code starts
  comparing copies for every card at once, and at the step after it the state watchers start answering
  about an earlier copy too (see [Coming next](#coming-next)).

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

For now the card itself stays a `Card`. Compare it, and hand it to systems and helpers, as before; only
reading its members changes. When the engine hands out references and views instead (D-40,
[Coming next](#coming-next)), those comparisons and hand-offs keep compiling, the codemod rewrites the
rest, and `===` between two references then compares copies.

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

### A selector's candidate, or a card taken from a zone: read directly, for now

The card a selector callback is asked about (`cardCondition`, `matchTarget`, `attackerCondition`, a cost
adjuster's `match` and the other five), the card an upgrade's attach condition is asked about
(`context.attachTarget`), a card a multi-select has selected, and a card that card code takes from a zone
itself (the parameter of a zone helper's `condition`, or the element of a callback or a `for … of` loop
over a zone's cards or some of them: the parameter of `filter`, `some` and the like, a `reduce`'s second,
both of a `sort`'s, but not over an event's `cards`, which are references) is read directly, as the card it
is now (D-38). So is a helper method's parameter that
every call passes one, or passes the cards, as U-Wing Reinforcement's `costSum(selectedCards.concat(card))`
does. The codemod leaves these reads as they are:

```ts
cardCondition: (card) => card.isUnit() && card.cost <= 2,
registrar.setAttachCondition((context) => !context.attachTarget.hasSomeTrait(Trait.Vehicle));
```

A card reached through a candidate (its `parentCard`, its `upgrades`, its attack's target) is not one, and
its reads go through the getter like any other card's:
`cardStates.getLastKnownProperties(card.parentCard).controller`.

Today the candidate, and a card taken from a zone, is the live `Card`. One PR after the sweep of SOR and
SHD hands every selector callback the candidate's current view instead, named `…Current`, and an attach
condition its `attachTarget`'s, and rewrites every set to match (D-38). A card taken from a zone follows
in a second switch across every set, once systems and the other inputs accept views: zone queries
(`getArenaUnits()`, `hand`, …), a zone helper's `condition`, and your own `filter` or loop over them hand
over current views, named and compared the same way (D-40). See [Coming next](#coming-next).

### Renamed members

| On `Card` | On the views |
|---|---|
| `getPower()` | `power` |
| `getHp()` | `hp` |
| `getPrintedPower()` | `printedPower` |
| `getPrintedHp()` | `printedHp` |
| `getType()` | `type` |
| `name` (deprecated on `Card`) | `title` |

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
unit which has just left play is not in play, so its last-known stats would never be read.

`isAttached()` is not such a guard, even on a card that can only be an upgrade, and stays the current
view's. "If attached unit is …" asks about the card the upgrade is attached to when the ability resolves,
and an upgrade that has left play by then is attached to nothing (the ruling on Darth Maul's Lightsaber,
2025-09-29, which `DarthMaulsLightsaber.spec.ts` pins). `wasInPlay()` would answer about the moment it left
play instead. The `parentCard` read after the check still comes from the last-known view, which, while the
upgrade is attached, is the card as it is now.

```ts
// before
amount: context.source.isInPlay() ? context.source.getPower() : 0
condition: (context) => context.source.isAttached() && context.source.parentCard.title === 'Darth Vader',
// after
const sourceCardLki = cardStates.getLastKnownProperties(context.source);
… amount: sourceCardLki.wasInPlay() ? sourceCardLki.asUnit().asInPlay().power : 0
condition: (context) => {
    const sourceCardLki = cardStates.getLastKnownProperties(context.source);
    return cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(sourceCardLki.asUpgrade().asInPlay().parentCard).title === 'Darth Vader';
},
```

Where the function reads none of those members from the last-known view, the check is about where the card
is now, and stays the current view's `isInPlay()`.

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

Read through: a member of it, `.length`, `.some(…)`, `.every(…)` or `.filter(…).length` whose
callback only reads members the views have of its element, a comparison with `null` or `undefined`, and a
test of its truth (`!`, the left of `&&`, a `?:` condition, an `if`, `while` or `do` test, also through
parentheses, a cast, or `&&` or `||` whose result is tested so; the left of `||` otherwise passes the card
on, so it is a use). Where the value is used as a card instead, it stays on the live card: see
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
reference's overload of `getCurrentProperties`, as it will for every card an event or a context holds once
D-40 types them as references (C6). That view has presence: `isInPlay()`, `isAttached()`, `isResource()`,
`zoneName`, `zone` and the attack members. The reference may name a copy that no longer exists, because
the card has since re-entered play or moved into a hidden zone (SWU 8.5.4). That copy answers as a copy
that is nowhere: not in play, attached or a resource, a `null` zone, and in no attack. An ability that
holds it has lost track of the card, so these are the answers the rules give it.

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
use would not compile. The codemod writes a note above each one, naming the use it narrows for. Where that
use is a read it also leaves on the live card (here,
[a card-valued member](#card-valued-members-used-as-cards) compared with a card), the read gets a note of
its own; the card handed to a function gets none:

```ts
// LKI migration, temporary: `context.source.isUpgrade()` stays on the live card to narrow it for `context.source.parentCard`.
// D-40 moves it onto the view with the use it narrows for (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
// Final form, roughly: `cardStates.getLastKnownProperties(context.source).isUpgrade()`.
// LKI migration, temporary: `context.source.parentCard` stays on the live card: it is compared with cards, which a reference never equals, so the card-valued member read on `context.source` elsewhere in the same function stays with it.
// D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
// Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
shouldCardHaveDamageModification: (card, context) => context.source.isUpgrade() && card === context.source.parentCard && cardStates.getLastKnownProperties(context.source.parentCard).title === 'Boba Fett'
```

A candidate needs none of this: it is read directly, so its checks narrow it as before. In new code,
narrow a card itself only where something needs a narrowed `Card`, and read everything else through the
view.

**Goes when** the use it narrows for leaves the live card, and the check moves onto the view with it: when
D-40 types the card's channel (the decisions doc's
[§7](./lki-redesign-decisions-and-insights.md#card-code-holds-no-card-d-40), C6) for most uses, and at
D-40's flip (C8) for a check that narrows for a compared card-valued member or an in-play id, which C6 keeps
on the live card through a cast until then. A member compared with a selector's candidate (Shield's, and
Boba Fett's Armor's in the example above) goes at the switch instead, and a check kept only for it goes
with it.

### Card-valued members used as cards

`target: context.source.parentCard`, `card === context.source.parentCard`: systems take cards, and a
reference never equals a card, so these stay on the live card until systems take references and the cards
compared are references or views (see **Goes when** below; the plan's F7). So does every card-valued member
read on the same card in the same function. A read of the card such a member gives goes through the getter
like any other: `cardStates.getLastKnownProperties(context.source.parentCard).title`. The codemod writes a
note above each, saying how the member is used (handed to a system, compared with cards, its cards compared
with a card, kept in a local, which the codemod does not follow, or used as a card some other way), and the
first in a function says that the card-valued members read on the same card elsewhere in it stay with it:

```ts
// LKI migration, temporary: `context.source.parentCard` stays on the live card: it is handed to a system, which takes a card.
// D-40 lets systems take a reference and moves it onto the view (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
// Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
target: context.source.parentCard
```

**Goes when** systems accept references and views (D-40's inputs step, C3) and D-40 types the card's
channel (C6), for a member handed to a system; systems follow the card, as they do today (D-34). A member
compared with a card goes when what it is compared with is a reference or a view as well (the switch, and
D-40's flip, C8); one compared with a channel's card stays on the live card through a cast from C6 until
then. One kept in a local, or used as a card some other way, goes before the flip, when D-40 types the
card's channel (C6): the codemod's residue rule (§7, "Card code changes"), or a hand edit where it does not
reach, moves it onto the view, and what takes its value then takes a reference.

### Files the codemod skips

- **Cards that create a delayed effect** (`delayedCardEffect`, `delayedPlayerEffect`,
  `whenSourceLeavesPlayDelayedCardEffect`). The effect runs in a later action, and some deliberately read
  live state then (SC-20), so each needs a decision. The codemod writes a note above the class. Its
  fourth line, the final form, is the same in every such file, since phase 4 decides each read's moment:

  ```ts
  // LKI migration, temporary: this card creates a delayed effect, which runs in a later action (SC-20), so the
  // codemod skips it and its reads of cards stay on the live card. Phase 4 migrates them by hand
  // (long-term-project-docs/lki-migration-guide.md, "Files the codemod skips").
  // Final form, roughly: each read goes through the getter: `cardStates.getLastKnownProperties(card)` for the card as it was when the effect was created, `cardStates.getCurrentProperties(card)` for the card as it is when the effect runs; phase 4 decides which for each read (SC-20).
  ```

  **Goes when** phase 4 migrates each by hand; before that, D-40 converts their reads of cards by hand as it
  types each channel (C5, C6), changing nothing.
- **The cards that have opted in** (`usesLkiRegistry = true`), migrated by hand already.

### Other reads left on the live card

The codemod writes a note above every other read it leaves, quoting the read as the code below has it (a
call of the member it reads as `()`, without its arguments) and saying why it stays:

```ts
// LKI migration, temporary: `card.activeAttack?.getSingleTarget().isUnit()` stays on the live card: the rewrite cannot keep its optional chaining.
// D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
// Final form, roughly: `cardStates.getLastKnownProperties(cardCurrent.activeAttack.getSingleTarget()).isUnit()`, after a test that `cardCurrent.activeAttack` is there.
matchTarget: (card, context) => card.isUnit() && card.isAttacking() && card.controller === context.player && card.cost <= 3 && card.activeAttack?.getSingleTarget().isUnit(),
```

(The read left is `isUnit()` on the attack's target, a card that `getSingleTarget()` returns. The other
reads are of the candidate, which is read directly. The final form drops the `?.` and names the test the
read then needs first, and names the candidate as the switch will, `cardCurrent`. A card card code will hold
as its current view is read directly there and keeps its `?.`: C-3PO's `topCardOfDeck?.printedCost`, a card
a zone query gives, becomes `topCardOfDeckCurrent?.asCosted().printedCost`.) The reasons:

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

A member the views do not have (`canAttach()`, `getBountyKeywords()`) stays on the live card as well, and
the codemod notes it the same way. So does a raw `printedPower` or `printedHp` field, which is the value
before overrides, where the views' members of those names apply them. D-40 gives each a member or a
getter call before its flip, as for the ability queries under [Coming next](#coming-next):

```ts
// LKI migration, temporary: `context.target.getBountyKeywords()` stays on the live card: the views do not have it.
// D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
// Final form: not known yet: D-40 has not decided its member or getter call.
bountyProperties: context.target.getBountyKeywords().map((bountyKeyword) => bountyKeyword.abilityProps),
```

One kind of read stays on the live card with no note from the codemod, and the sweep writes its note by
hand, in the same form (step 3 under [Sweeping a set](#sweeping-a-set)): a read on **a receiver the
codemod cannot type**, a card it does not know is one, such as `context.targets.friendlyUnit`,
`ifYouDoContext.events[0].card`, `event.parentCard`, an attack's target, or the card an ongoing effect
hands its callback. The report lists these reads ("Card members read on other untyped receivers") among
others that are not of cards (`event.type`), which get no note.

```ts
// LKI migration, temporary: `context.targets.friendlyUnit.damage` stays on the live card: the codemod cannot tell that `context.targets.friendlyUnit` is a card.
// D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
// Final form, roughly: `cardStates.getLastKnownProperties(context.targets.friendlyUnit).asDamageable().damage`.
amount: context.targets.friendlyUnit.damage + 1,
```

**Goes when** D-40 types the card's channel, before its flip (C5, C6): the present switch (C5) or the
codemod's residue rule (C6) moves the read onto the view where it reaches it, and a hand edit does
elsewhere, with a test for the missing card before the read, a type the view can follow, a getter reached
another way, or a member or getter call for what the views leave out.

### The legacy last-known information

`event.lastKnownInformation`, and an attack event's `attackerLastKnownInformation`, are the struct the getter
replaces, as is an attack event's `defendersLastKnownInformation`. The codemod leaves their reads as they
are and writes a note above each, wherever the struct is read from (an event, `ifYouDoContext.events[0]`,
a state watcher's entry, or a helper that returns it, such as `CostHelpers.getExploitedUnits()`):

```ts
// LKI migration, temporary: `event.lastKnownInformation.type` reads the legacy last-known information, which the getter replaces.
// Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
// Final form, roughly: `cardStates.getLastKnownProperties(event.card).type`.
onCardDefeated: (event, context) => EnumHelpers.isUnit(event.lastKnownInformation.type) && …
```

**Goes when** phase 4 migrates the card (its step 2): the read goes to
`cardStates.getLastKnownProperties(…)`, of the event's `cardRef` where the event has one before D-40's
flip, and of its `card` after it, and `lastKnownInformation.arena` becomes `arena`.

### In-play ids compared by hand

`cardPlay.card !== context.source || cardPlay.inPlayId !== context.source.inPlayId` tells two copies of a
card apart by hand, through `inPlayId` or `mostRecentInPlayId` (or `identityId`, the counter behind both),
which the views do not have. The codemod writes a note above each:

```ts
// LKI migration, temporary: `context.source.inPlayId` stays on the live card: it tells copies apart by hand, and the views have no in-play id.
// D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "In-play ids compared by hand").
// Final form, roughly: `cardPlay.card !== context.source`.
```

**Goes when** D-40's flip makes `context.source` and the watcher entries references (C8): the pair of
comparisons becomes one comparison of references (register §E). From the typing of `context.source` (C6)
to the flip, the in-play id is read through a cast, under a site suppression of the typed guard.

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
   member. Look over the sets' reads of a card's `zone` (`grep -rn '\.zone\b'` over their folders): D-40
   removes `zone` from the views, tentatively (open question 10), for `zoneName`, a `captor` reference and
   `Player` queries. If one of them cannot be written that way, stop and raise it with the maintainer,
   explaining the case, before going on: the fallback is a narrow card-facing zone, and the maintainer
   decides whether to take it.
3. Write the one kind of note the codemod does not, in its form: above each read of a card on a receiver
   it cannot type (under [Other reads left on the live card](#other-reads-left-on-the-live-card)). The
   report's list gives the kind of note each gets. A member the views have gets the note in the example
   there. A card-valued member used as a card (handed to a system, compared with a card, or its cards
   searched for one) gets the note the codemod writes for that use under
   [Card-valued members used as cards](#card-valued-members-used-as-cards), since it stays on the live card
   whatever its receiver: on the view it is a reference, which a system does not take yet and which never
   equals a card (Power Failure's `context.targets.selectedUnit.upgrades`, Survivors' Gauntlet's
   `context.targets.chooseUpgrade.parentCard`).
   A member the views do not have or an in-play id gets the note the codemod writes for that kind
   (Evidence of the Crime's `context.targets.upgrade.canAttach()`), and a raw `printedPower` or `printedHp`
   the one for the value before overrides. A note has three parts, as the codemod's do: it quotes the read
   and says why it stays, on the line marked `LKI migration, temporary:`; then a line says what changes it
   and points to this guide's section; and a last line gives the final form. Notes of two kinds are never
   merged: each keeps its own line saying what changes it, and its own final-form line. Put each note above
   the property or statement the read is in, after any comment already there but above an
   `eslint-disable-next-line` directive, as the codemod puts its own. The codemod writes every other note
   itself (kept checks, card-valued members used as cards, other reads left on the live card, members the
   views do not have, the legacy last-known information and in-play ids).
   For the final-form line, start from the report's last column, "Final form, roughly", which gives each
   read's final form as the codemod would write it on a card (the codemod's
   [README](../scripts/lki-codemod/README.md) says how, under "A note's final form"). The column already
   reads a card-valued member of another card off that card's view, since the card holding it becomes a
   reference, which has no such member (`context.targets.upgrade.parentCard.title` becomes
   `cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.targets.upgrade).asUpgrade().asInPlay().parentCard).title`),
   and reads a candidate or a card a zone query gives directly, as the current view card code will hold
   (`topCardOfDeckCurrent?.asCosted().printedCost`). A note on several reads gives their forms in the order
   it quotes the reads, and names a test they all need first once, after them all. Correct the column for a
   card D-40 hands card code as its current view that the column does not recognize (see
   [Coming next](#coming-next)): a dynamic effect's target (the parameter of `modifyStats((target) => …)` or
   `gainKeyword((target) => …)`), or the card of a system's or a cost adjuster's `amount` callback. It is
   read directly too, with no getter, and named `…Current`: `targetCurrent.controller`.
4. Read a card once where the codemod left two getter calls on it in one function. It makes a local only
   for a parameter or a chain of properties from one, and for a card that may be missing only where every
   run of the function reads it (see [A card that may be missing](#a-card-that-may-be-missing)). A hand
   fix makes the others: a loop's variable gets its local at the top of the loop body, and where the reads
   follow a guard, the guard becomes an early return with the local after it, so the getter still runs only
   where the card was read before (Tarfful, and Tobias Beckett and Pre Vizsla with a candidate's check as
   the guard). Where every read of a local starts with the same assertion (`asUnit()`) and one of them runs
   every time the function does, the assertion moves into the local's declaration. No file in SOR or SHD
   needs this: Strafing Gunship, the earlier example, reads only attack members on its local, which the
   current view answers for every card without `asUnit()`.
5. Verify as the plan's step 3.3 says: the normal and undo suites unchanged, `tsc`, `eslint`,
   `validate-cards`, `validate-specs`, `npm run lki-codemod-test`, `npm run lki-codemod-swept`, and
   `npm run lki-audit`, whose section J lists any read where a view answered differently from the card.

When review changes the codemod, rerun it over the sets already swept, in the same PR. A rerun changes
nothing it did before, so it carries a change that makes it rewrite more. A change to how it rewrites a
read, or one that makes it rewrite less, has to regenerate those sets from before their sweep, and redo
their hand fixes. CI's `npm run lki-codemod-swept` fails any PR after which the codemod would change a
swept set's file, whether the change is to the codemod, to the engine or to the card. A change to a note's
wording, its final-form line included, does not reach the swept sets: a rerun finds a note by the read it
quotes and leaves its text as it is, so that check passes with the old wording. Reword those sets' notes
in the same PR, the hand-written ones with them. Nor does a rerun add a final-form line to a note already
there, so `npm run lki-codemod-swept` also fails, naming the file and line, when a note in a swept set has
no final-form line right after its line pointing to this guide. Add the line by hand, as the codemod
writes it for that kind of note.

## Coming next

- **Cards opt in one at a time** (phase 4). A card's reads then answer from last known information where
  D-37 says so. Each card moves with its own spec. No card switches `event.card` to `event.cardRef`:
  D-40's flip makes `event.card` the reference itself, and the plan has opt-ins resume at scale after it.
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
- **Card code holds no `Card`** (D-40, decided 2026-12-12). Every card the engine hands card code becomes a
  reference or a current view; the plan, with its steps C0 to C13, is ["Card code holds no
  `Card`"](./lki-redesign-decisions-and-insights.md#card-code-holds-no-card-d-40) in §7 of the decisions
  doc. What follows is the plan as proposed; the decisions doc lists the questions it leaves open. A card you
  name (`context.source`, `context.target`, an event's cards, the attack's attacker and defenders, a watcher
  entry's card, `context.player.base`, a created token) becomes a reference to the copy it is about, read
  through the getter as now. A card your ability moves itself (plays it, returns it to hand) is then named
  as it arrived, as is a token it creates once the token is in play, so a `then` step that reads
  `context.target` after playing it reads the card it played. `===` between two references keeps compiling,
  and then compares copies. A card you are handed to judge now (a zone's cards as `getArenaUnits()` or
  `hand` returns them, the parameter of a zone helper's `condition` or of your own `filter` or loop over
  them, a dynamic effect's target, a system's or a cost adjuster's `amount` callback) becomes its current
  view, as a selector's candidate does: named `…Current`, compared with `is()` and `isOneOf()`, handed on as
  `.ref`. So reading a card taken from a zone directly, as this guide shows today, is interim. Until the
  engine hands out references, compare a card it gave you only with `===` against another card it gave you,
  or with `is()` and `isOneOf()`: a reference you make with `.ref` or `getIdentity()` never equals one.
  The current view loses `zone`, whose cards are live: `zoneName`, a captured card's `captor` (a
  reference) and `Player` queries replace it (decided tentatively; see open question 10 in the decisions
  doc). Systems, messages and the other inputs accept references and views first. The codemod makes the changes,
  and nothing changes in behavior until one PR makes every reference channel hold references at once. A
  lint rule keeps `this` in a card class to the class's own members. At the plan's gate (C11) card files
  stop importing card types, so a cast to one goes. The getter's `Card` overloads go last.
- **Systems and the other inputs accept references and views** (D-40's C3: system targets, `otherThan`,
  message and chat arguments, the watcher queries, `canAttach`, the copy effects), so a card-valued member
  handed to a system goes through the view once D-40 types its card's channel (C6).
- **The state watchers key by identity** (D-40, after the flip). Their queries take a card or a reference
  to its current copy (`currentCardOf`), and fail for an earlier copy, because they key by card and in-play
  id. Keyed by identity, they answer about an earlier copy too. Their entries' cards become references,
  and values as of the event come from a record the watcher writes.
- **Ability queries** (`getConstantAbilities()` and the like) get a member or a getter call. The current
  view answers the three questions the selectors ask (`hasWhenDefeatedAbility()`, `hasWhenPlayedAbility()`,
  `hasAnyAbility()`); the last-known view leaves abilities out.
- **Delayed-effect cards** are migrated by hand.
- **Direct reads in card code** get a lint rule of their own (D-28), on for each channel as D-40 types it,
  and a typed check fails any `Card`-typed expression in card code.
- **The codemod is deleted** once the migration is complete, with its npm scripts (`lki-codemod`,
  `lki-codemod-test`, `lki-codemod-swept`), its CI job, `sweptSets.json`, its fixtures, and the pointers
  to it in `eslint.config.mjs` and the lint rules, each marked as temporary until then. The lint rules for
  swept sets then apply to every set.
