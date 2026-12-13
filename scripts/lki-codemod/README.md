# LKI codemod

Step 3.2 of the LKI migration (`long-term-project-docs/lki-redesign-decisions-and-insights.md`). It rewrites card
code's reads of cards to go through the card state getter, so that a card which opts in to last known
information (`usesLkiRegistry`) reads the right moment by default. The card sets are swept two per PR, and the
swept files are reviewed (plan, step 3.2); `long-term-project-docs/lki-migration-guide.md` shows each rewrite before
and after, and how a set is swept. It is re-runnable: a rerun over files it has already swept changes nothing it did
before, so when the codemod changes, the sets already swept are swept again (see "Swept sets stay swept").

LKI migration, temporary: the codemod is deleted once the migration is complete, together with its npm scripts
(`lki-codemod`, `lki-codemod-test`, `lki-codemod-swept`), its CI job (`lki-codemod` in
`.github/workflows/pullrequest.yml`), `sweptSets.json`, its fixtures, and the pointers to it in the lint rules and
`eslint.config.mjs` (see "Coming next" in `long-term-project-docs/lki-migration-guide.md`).

```bash
npm run lki-codemod                         # report only: build/lki-codemod/report.md
npm run lki-codemod -- --sets SOR SHD       # limit to some card sets (`SOR`, or the folder `01_SOR`)
npm run lki-codemod -- --files Wampa.ts     # limit to some card files (paths or file names)
npm run lki-codemod -- --check              # transform in memory and type-check, writing nothing; previews in build/lki-codemod/preview/
npm run lki-codemod -- --write              # transform and save, then run eslint --fix on the changed files
npm run lki-codemod -- --switch             # the switch of selector candidates to views (D-38), with the options above: build/lki-codemod/switch-report.md
npm run lki-codemod-swept                   # --check over the swept sets (sweptSets.json): fails, naming the files, if it would change any or a note there has no final-form line
npm run lki-codemod-test                    # the codemod's own tests (fixtures/)
npm run lki-codemod-test -- --update        # rewrite the fixtures' expected outputs; review the diff
```

## What it rewrites

A **read** is a member of `Card` that the views expose (`cardMembers.ts`), read on a **card receiver**: an expression
the compiler types as a card, or one of the `any` expressions the phase-0 survey fixed (`context.target`,
`ifYouDoContext.target`, `event.card`, and callback parameters named `card`, `unit`, `upgrade` or `attacker`).

Each read goes to one view, named by the call (D-37):

| Read | View |
|---|---|
| presence: `zoneName`, `zone`, `isInPlay()`, `isAttached()`, `isResource()`, `isAttacking()`, `isDefending()`, `activeAttack` | `getCurrentProperties` |
| everything else | `getLastKnownProperties` |

A **candidate** is read directly, as the card it is now (D-38), so the codemod leaves its reads as they are, typed or
not, and only counts them in the report. Reading it directly is interim (D-40, card code holds no `Card`): `--switch`
makes a selector's candidate its current view, and its extension, the present switch, does the same for a card taken
from a zone, after which those are views rather than candidates. A candidate is:

- a selector's candidate: the first parameter of one of the nine selector callbacks (`cardCondition`, `matchTarget`,
  … and `match`, a cost adjuster's), a card a multi-select has selected (the element of a callback or a loop over the
  selection, alone or with the candidate, `selectedCards.concat(card)`, or a card taken from it by its index), or the
  card an upgrade's attach condition is asked about (`context.attachTarget` in `setAttachCondition`);
- until the present switch (D-40), a card that card code takes from a zone itself (F2): the parameter of a zone
  helper's `condition`, or the element of a callback over a zone's cards (the first parameter, a `reduce`'s second,
  both of a `sort`'s) or of a `for … of` loop over them, where the cards are the zone's, some of them (`filter`,
  `slice`, `sort`, …), or a constant that holds them. An event's cards (`events[0].cards`) are not a zone's: D-40
  makes them references, so a callback over them reads its card through the getter (Scanning Officer);
- a parameter of one of the card's own methods that every `this.method(…)` call passes a candidate to, or the
  selection or a zone's cards, for a parameter that holds them.

A cast, `!`, `satisfies` or parentheses around a candidate leave it one (`(card as IUnitCard).getPower()`).

A card reached through a candidate (`card.parentCard`) is not one, and its reads go to the views like any other card's.

Exceptions:

- An `isInPlay()` on a receiver whose in-play members (a unit's stats, an upgrade's `parentCard`, …) the same function
  reads from the last-known view is the guard for those reads, so it becomes that view's `wasInPlay()` (plan,
  step 3.2). It stays the current view's presence read where none of those reads is rewritten. `isAttached()` always
  stays the current view's, on an upgrade too: "if attached unit is …" asks about the card it is attached to when
  the ability resolves, and one that has left play by then is attached to nothing (the ruling on Darth Maul's
  Lightsaber, 2025-09-29), where `wasInPlay()` would answer about the moment it left play (revised 2026-12-13).
- `getPower()`, `getHp()`, `getPrintedPower()`, `getPrintedHp()` and `getType()` become `power`, `hp`,
  `printedPower`, `printedHp` and `type`, and a card's `name`, deprecated on `Card`, becomes `title`.
- Card-valued members (`upgrades`, `capturedUnits`, `parentCard`, `parentUnit`) are references on the views. One
  whose value is only read in turn goes through the view, and each read of its value through the getter:
  `context.source.parentCard.title` becomes
  `cardStates.getLastKnownProperties(<view>.asUpgrade().asInPlay().parentCard).title`.
  Read in turn means a member of it, `.length`, a `some`, `every` or `filter(…).length` callback that only reads
  members the views have of its element (directly, or through the getter as the codemod writes such a read), a
  comparison with `null` or `undefined`, or a test of its truth: `!`, the left of `&&`, or the condition of `?:`,
  `if`, `while` or `do`, also through parentheses, a cast, either side of `&&` or `||`, or the left of `?? false`,
  whose result is tested so (`readThroughUse` and `isTruthTested` in `analysis.ts`). The left of `||` is not one
  otherwise, since `||` gives the card on. One used as a card (handed to a system, compared with a card) stays on
  the live card, because systems take cards, not references (F7), and so does every card-valued member read on the
  same receiver in the same function; a note says so (see "What it leaves, and reports"). A read through one left
  live is rewritten like any other read.

## How it rewrites

- **A local per receiver,** when a function reads the same receiver twice or more, a read needs a guard (below), or a
  card-valued member is read through it (so that the getter for the member's value does not take another getter's
  call), and the receiver is a chain of properties from a parameter with no call and no card in between (`card`,
  `context.source`, `context.player.base`): `const sourceCardLki = cardStates.getLastKnownProperties(context.source);`
  at the top of the function, and every read of that receiver in the function goes through it. Guards then narrow the local as they
  narrowed the card. The name is the receiver's, then the moment: `Lki` for the last-known view and `Current` for the
  current view (`baseLki`, `baseCurrent`). `event.card` is `card` (`cardLki`), since `eventCardLki` would read as an
  event card's, and a context's `source` and `target` are `sourceCard` and `targetCard` (`sourceCardLki`,
  `targetCardLki`). A name is numbered only where nested functions would otherwise reuse it.
- **A receiver that may be missing** (anything but a parameter, its `.source` or a player's `.base`: `event.card`,
  `context.target`) gets that local only where the function dereferences it every time it runs (`isEvaluatedOnEveryPath`
  in `plan.ts`: outside any branch, short circuit, loop or nested function, and before any `return`), so the getter at
  the top fails only where today's read failed. Otherwise its reads are written inline where they are, except that a
  guard, which narrows only a local, and an optional read (`target?.title` becomes `targetCardLki?.title`) get a
  local made only when the card is there: `const targetCardLki = context.target ? cardStates.getLastKnownProperties(context.target) : undefined;`.
- **Inline** for every other receiver (a call, or a chain through a card): `cardStates.getLastKnownProperties(event.card).title`.
- **Narrowing the compiler asks for** is added from the type checker's errors, in forms that keep today's
  behavior, including where today's read throws (plan, step 3.2: "the rewrite must not turn a read that throws
  today into one that does not, or the reverse"), with the three exceptions below:
  - `asUnit()`, `asUpgrade()`, `asInPlay()` where today's read throws on any other card (a missing method, or the
    zone gate);
  - `x.hasCost() && x.cost <= n` around a comparison, and `(x.hasCost() && x.cost)` where only its truth matters (a
    condition, `!`, `&&` or `||`, or what a predicate returns: a selector, a `condition`, a `when` handler, a
    `filter` callback), which keep today's `undefined` on a card with no cost (plan, step 3.2, "Where the
    live-only getter is not identical");
  - `x.asCosted().cost` where the value itself is used (an amount, an argument, a sum). This is the first
    exception: today's read is `undefined` there on a card with no cost, and the assertion fails instead, since an
    `undefined` amount is a bug handed on to whatever uses it. Every such read in the census was on a card that
    always has the member (D-14). The report lists each one for review, under "Asserted where today's read is
    `undefined`";
  - the same forms with `canBeExhausted()` and `asExhaustable()` for `exhausted`, and `canBeDamaged()` and
    `asDamageable()` for `damage`, `hp` and `remainingHp`. These two checks ask about the view's moment, not only the
    kind as `Card`'s do, so the guard answers false for a unit out of play, where today's read throws. This is the
    second exception;
  - none for the attack members (`isAttacking()`, `isDefending()`, `activeAttack`), which the current view answers
    for every card: a card that is neither a unit in an arena nor a base is in no attack. This is the third
    exception: today's read throws on a unit outside the arenas, and `isAttacking()` on a card that is not a unit;
  - none for an untyped receiver, which gets the reference's overload of `getCurrentProperties`: that view has
    presence, which is all the codemod reads through the current view. A read of anything else there would need
    `isSameCopy()` first, a branch the rewrite does not add, so it would stay on the live card and the report would
    list it (the full dry run finds none).
- **A guard kept on the live card:** a kind check (`context.source.isUpgrade()`, `card.isUnit()`, …) that a later live
  access needs, because it narrows the card for a card-valued member used as a card, for passing the card on, or
  for a member the views do not have, stays as it is, and the receiver's other reads are rewritten. A note above
  it, marked `LKI migration, temporary:`, names the use it narrows for (`notes.ts`). A rerun finds the note by its
  subject, as it finds any of its notes (below), and does not write it twice.
- **A card-valued read the view cannot give** (its narrowing does not compile, or a read of its value needs a member
  of the current view that a reference's view has only after `isSameCopy()`) goes back to the live card on its own;
  the receiver's other reads are still rewritten.
- **`cardStates` in scope:** the codemod adds the `cardStates: ICardStateGetter` parameter to `setupCardAbilities`,
  `setupLeaderSideAbilities` and `setupLeaderUnitSideAbilities` where it is missing, and to a helper method that
  reads a card, passing it at the helper's call sites.

## What it leaves, and reports

The report (`build/lki-codemod/report.md`) lists every read it leaves and why; the candidate reads, which it leaves by
design, are only counted. Above each read it leaves it writes a note, marked `LKI migration, temporary:`, that quotes
the read as the code below has it, on one line, without the comments inside it and with a call of the member it reads
shown as `()`, without its arguments, says why it stays and what changes that (`notes.ts`), and ends with its final
form, roughly what the code reads once D-40 is done ("A note's final form", below); a guard kept on the live card gets
the note described above. The note goes above the statement or object property the read is in, after any comment
already there, but above an `// eslint-disable-next-line` directly above it, which applies to the line after it. A
rerun finds a note whose subject is the read (the code a line of the note starts with, up to what the line says of it:
`stays on the live card`, `reads the legacy last-known information`, …), on its statement or one around it, and does
not write another; a read a note only mentions, as a kept guard's note names the use it narrows for, is not noted by
it. A rerun never reads a note's final-form line.

- Files that create a delayed effect, which spans an action boundary (SC-20), and the cards that have already opted
  in: both are migrated by hand in phase 4, and the codemod writes a note above the class of each delayed-effect file
  saying so. Before that, D-40 converts their reads of cards by hand as it types each channel (C5, C6).
- A read that would not compile after the rewrite, with the error: the read the error is on, or the reads whose
  value reaches it through a local (`const arena = card.zoneName;` and then `{ arena }`). It leaves every read of
  that receiver in that function. Only when it cannot tell which read an error comes from does it leave every read
  in the function around the error.
- The guards kept on the live card (above).
- Reads where `cardStates` cannot be brought into scope: `setupStateWatchers`, constructors, property
  initializers, engine methods a card overrides (`deployActionAbilityProps`), and helpers called from those.
- Optional-chained reads the rewrite cannot keep, where the getter would be called on a missing card: a `?.` inside
  the receiver (`event.card?.parentCard.title`), an optional call, or a `?.` on a receiver that cannot have a local
  (`card.parentCard?.title`).
- Card-valued members used as cards (above). The note says how the value is used, which is what ends the use: handed
  to a system, which takes a card, or cards where the value is still cards (`upgrades`, but not one of them picked
  out with `find(…)`, `at(…)` or `[i]`) or it is given more than one (an array, two of its properties), until D-40
  lets systems take a reference and moves the member onto the view; compared with a card (`===`, or looked for among
  cards with `includes` or `indexOf`), or its cards searched for a card, until D-40's flip compares references; kept
  in a local, which the codemod does not follow; or any other use (returned, handed to a function, a member the views
  do not have read on it). D-40 moves the last two onto the view before its flip. The value is followed through what
  hands it on as it is: parentheses, a cast, `!` or `satisfies`, a branch of `?:`, `??`, `||`, the right of `&&`, a
  spread, an array, some or one of its own cards (`filter(…)`, `find(…)`, `[0]`, …), and cards that include it
  (`concat(…)`) (`cardValuedUseOf` in `analysis.ts`). The note of the first one in a function says that the
  card-valued members read on the same card elsewhere in the function, whose values go through the getter, stay live
  with it, and names that card. One whose value another read reads, itself or a card picked out of it
  (`upgrades[0].title`, `upgrades.find(…).title`), needs no note of its own: that read's note quotes it, or it is the
  getter's argument.
  Where every one in a function is quoted so, no note says that the members stay with them (no card has that today).
  One the view cannot give where its value is read (above) gets the note of a read that does not compile.
- Members of `Card` the views do not have: a non-static member that a class of its hierarchy declares
  (`server/game/core/card/`) and the codemod does not map onto the views, other than the names the views declare,
  what every game object has (`isCard()`, `getShortSummary()`), the engine's machinery (`getImplementationId()`,
  `toString()`, `setupLeaderBackSide`, …), the backing fields (`_title`), and the mutators, a method whose every
  declaration returns `void` or is named as a change (`addDamage()`, `takeControl()`, `register…`, `setup…`)
  (`missingMembersOf` in `analysis.ts`). Among them are `canAttach()`, `getBountyKeywords()`,
  `getTriggeredAbilities()` and `printedKeywords`. So are a unit's raw `printedPower` and `printedHp` fields, the
  values before any override of its printed attributes, where the views' members of those names have the override,
  and the note says so. On a typed card the member must be the card's own, not a helper of the card's class; on an
  untyped receiver from the fixed set, its name is enough. Not on `super`, whose methods a card class calls as it
  overrides them.
- Reads of the legacy last-known information, `lastKnownInformation` and an attack event's
  `attackerLastKnownInformation` and `defendersLastKnownInformation`, on whatever has it: an event, or a state
  watcher's entry, which copies it. The note quotes the member read off it, with the source's optional chaining
  (`event.lastKnownInformation?.type`), or the struct itself where nothing is read off it. A member read off a value
  of its type that no such member holds is noted too: `ILastKnownInformation`, as `CostHelpers.getExploitedUnits(…)`
  gives it, or a watcher's `IStateWatcherLKIEntry`.
- In-play ids, `inPlayId` and `mostRecentInPlayId`, and `identityId`, the counter behind both, read on a card, with
  which card code tells two copies of a card apart by hand.

Above one statement or property, the notes one run writes go in the order of the migration guide's sections: kept
guards, card-valued members (by what ends the use: systems that take a reference, then D-40's flip, then the move onto
the view before it), the other reads left on the live card, members the views do not have, the legacy last-known
information, and in-play ids. Each note keeps its own line saying what changes it, then its own final-form line, so
notes of two kinds are never merged; reads of one kind that change the same way share a note, with a line for each
reason. A rerun that adds a note puts it below the notes already there. A candidate is read directly, so none of its
reads gets a note, nor does anything in a skipped file but the note on a delayed effect.

The report also lists, without changing them, the members of `Card` read on an `any` receiver outside the fixed set
(`context.targets.friendlyUnit.damage`): those the views have (apart from `name`, which every game object has), those
they do not, and the in-play ids, each with the kind of note such a read of a card gets, but not the members read off
the legacy last-known information, which get the codemod's own note. It lists `name` read on an untyped receiver from
the fixed set as well (`context.target.name`), which it leaves as it is there, since a player has a `name` too
(`everyObjectHasIt` in `cardMembers.ts`); on a typed card it becomes the view's `title`. Some of those receivers are
cards and some are not, which only a reader can tell, so the codemod writes no note for them: the sweep writes one by
hand above each that is a card, in the form of the codemod's, its final-form line included (the migration guide's
"Sweeping a set", step 3). The report's last column gives the final form the codemod would write for the read on a
card (`untypedFinalForm` in `report.ts`), to start from; where the receiver is not a card (`event.parentCard` on an
event), it means nothing. Every other note the codemod writes itself, and it leaves a hand-written note as it is. The
report also lists the reads it asserted with `asCosted()`, `asDamageable()` or `asExhaustable()` where today's read is
`undefined` on a card without the member (above), so that a reader can confirm the card always has it.

### A note's final form

The last line of each note, right after the one that points to the guide, shows roughly what the code reads once
D-40 is done, in code (`finalFormLine` in `notes.ts`). Shield's two notes, for example:

```ts
// LKI migration, temporary: `context.source.isUpgrade()` stays on the live card to narrow it for `context.source.parentCard`.
// D-40 moves it onto the view with the use it narrows for (long-term-project-docs/lki-migration-guide.md, "Checks kept on the live card").
// Final form, roughly: `cardStates.getLastKnownProperties(context.source).isUpgrade()`.
// LKI migration, temporary: `context.source.parentCard` stays on the live card: it is compared with cards, which a reference never equals.
// D-40's flip compares references instead (long-term-project-docs/lki-migration-guide.md, "Card-valued members used as cards").
// Final form, roughly: `cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard`.
```

`render.ts` works it out for each kind of note:

- A kept guard, a card-valued member used as a card (whatever the use, which the note's first line names), and a read
  left for its optional chaining or because its rewrite does not compile: the read through the getter, as the rewrite
  writes it on a view nothing has narrowed (`getterRead` in `narrowing.ts`). That is the getter of the read's view;
  the receiver without its casts, since card files stop importing card types at D-40's C11; the narrowing the
  type-check loop adds before the member (`narrowingFor`, which `check.ts` shares), with a check written as its
  assertion (`asCosted()` where the loop adds `hasCost()`); and the view's name for the member (`getPower()` is
  `power`, `parentCard.controller` is `parentCardController`). In the code it quotes, a member of a card's zone is
  the view's (`card.zone.captor` is `card.captor`, `zone.name` is `zoneName`; `finalCode` in `notes.ts`), and each
  `?.` becomes `.`, so the form ends with the test it needs first:
  `` `cardStates.getLastKnownProperties(cardCurrent.activeAttack.getSingleTarget()).isUnit()`, after a test that `cardCurrent.activeAttack` is there ``.
- A member the views do not have: what D-40 gives card code in its place (`missingMemberFinals` in `cardMembers.ts`).
  For `internalName` and `printedType`, the last-known view's member of that name; for `uuid`, the card itself, a
  reference used as the key; for a list of abilities, a question on the current view (`hasWhenDefeatedAbility()`, or
  `has…Ability()` for a list with no question yet); and the current view's `canAttach(…)`, whose home (a member of
  the view or a call of the getter) is open. Not known yet for the others, a raw printed field among them.
- The legacy last-known information: the read, through the getter, of the card it is about, the event's `card` or,
  roughly, since which reference it is bound to is not settled, the attack's attacker (`event.attack.attacker`); for
  `lastKnownInformation.card`, the card itself; for the struct on its own, the card's last-known view. Not known yet
  for `defendersLastKnownInformation`, which is to be deleted, nor where only a type says the value is the struct (an
  exploit cost's units, a watcher's entry).
- An in-play id: the comparison of references D-40's flip leaves in its place. That is the comparison of the cards
  beside it under the same `&&` or `||` (`cardPlay.card !== context.source`), or of the two cards whose ids it
  compares; otherwise `` `<the comparison>` goes, and the cards compare as references ``.
- A read `cardStates` cannot reach: not known yet, since no decision gives that code the getter.
- The note on a delayed effect: the same line in every such file, since phase 4 decides each read's view (SC-20).

A card that a form hands to the getter, or tests is there, is written as it can be once D-40 has made the card that
holds it a reference, which has no members of its own (`card` in `finalFormWriter`, `render.ts`). Where it is a
card-valued member read on a card (`context.source.parentCard`, `context.targets.x.parentCard`), or one of the cards
picked out of one with `[i]`, `find(…)` or `at(…)` (`event.card.upgrades[0]`), the member is read off that card's
last-known view, with its narrowing, and so in turn is the card it is read on, where that is one too:
`context.source.parentCard.title` is
`cardStates.getLastKnownProperties(cardStates.getLastKnownProperties(context.source).asUpgrade().asInPlay().parentCard).title`.
Where the test a form needs first would be that an upgrade's `parentCard` or `parentUnit` is there, the form starts
instead with the guard the codemod writes for an upgrade, which asks whether it is attached now (the ruling on Darth
Maul's Lightsaber):
`` `cardStates.getCurrentProperties(context.source).isAttached() && cardStates.getLastKnownProperties(…).hasSomeTrait(Trait.Force)` ``.
`<x>.parentCard.controller` stays the upgrade's own member,
`cardStates.getLastKnownProperties(<x>).asUpgrade().asInPlay().parentCardController`. Those members read on cards
are the plan's (`cardValuedAccessesOf` in `plan.ts`), where an untyped card counts as one unless it goes by the name
of an event (`event.parentCard`, the card an upgrade is attached to) or of the legacy last-known information
(`cardKindOf` in `analysis.ts`). Such a member anywhere else in a form, such as in a call's arguments, is left as the
code has it. The report's last column is written the same way.

A card that card code holds as its current view once D-40 is done is read directly, with no getter, and named as the
switches name it (`currentViewOf` in `analysis.ts`, `isView` in `finalFormWriter`): a candidate, which D-38's switch
names for the view (`card` becomes `cardCurrent`), and a card a zone query gives, which C5's present switch hands
over as a current view: `getTopCardOfDeck()`'s, one picked out of a zone's cards (`hand[0]`,
`getArenaUnits().find(…)`), or a constant made from one, named the same way. Its `?.` stays, so the form needs no
test: `` `topCardOfDeckCurrent?.asCosted().printedCost` `` (C-3PO). The cards of engine callbacks, which C5 hands over
as current views too (a dynamic effect's target, an `amount` callback's card), are not recognized: their reads are
mostly on untyped receivers, whose notes the sweep writes by hand (the guide's "Sweeping a set", step 3).

A note on several reads gives their forms in the order it quotes the reads, each once, naming a test they all need
first once, after them all (`` `a` and `b`, after a test that `x` is there ``), and then, for each reason a
final form is not known yet, the reads it applies to and why (`` not known yet for `<read>`: <why> ``); where no form is
known and there is one reason, the line is `// Final form: not known yet: <why>.`. The arguments of a call handed a
function are `…` (`context.events.find(…).card`), so that it stays one line. It is rough: nothing type-checks it, and
it shows where the code goes rather than a rewrite to apply as it is. A rerun never reads it, so a change to what the
codemod writes there reaches the notes already written only by hand (see "Swept sets stay swept").

## Swept sets stay swept

`sweptSets.json` lists the sets the sweep has rewritten; the PR that sweeps a set adds it there. `eslint.config.mjs`
reads the same list, and turns on `forceteki/prefer-exclude-self` in those sets: a selector's `cardCondition`, a
constant ability's `matchTarget` or an attack's `attackerCondition` that compares its candidate with the ability's own
card (`card !== context.source`, among any of the conditions joined by `&&`) says `excludeSelf: true` instead, which
the rule's fix writes.
`npm run lki-codemod-swept` (`--swept`) runs the codemod over exactly those sets, in memory as `--check` does, and
fails, naming the files, if it would change any. CI runs it in the `lki-codemod` job, so a change that the codemod would
answer with a change to a swept card (a card edited with a live read, an engine signature the type-check loop now
reads differently, a change to the codemod) fails in the PR that makes it rather than in the next sweep. When it
fails, look at the new text under `build/lki-codemod/preview/`. If it is right, run
`npm run lki-codemod -- --sets SOR SHD --write` (the sets it names), review the change and commit it with the change
that caused it; if it is wrong, fix the codemod. It does not catch a change to a note's wording: a rerun finds a note
by the read it quotes and leaves its text as it is, so the PR that rewords a note, its final-form line included,
rewords it in the swept sets too, the hand-written notes with them. Nor would that check see a note without its
final-form line, since a rerun does not add the line to a note already there. So, after it, `--swept` reads each card
file of those sets as it is on disk and fails, naming the file and line, for each note marked
`LKI migration, temporary:` that has no `// Final form` line right after its line pointing to the guide
(`notesWithoutFinalForm` in `notes.ts`). Add the line by hand, as the codemod writes it for that kind of note ("A
note's final form", above).

## The switch to views (`--switch`)

D-38 hands each selector callback a current view of its candidate in place of the card: the narrowest view the
selector's filters make sound (`Candidate` in `server/game/TargetInterfaces.ts`). The PR that makes that change runs
`--switch` once, over every set, and applies its output; no PR before it does, and the sweep never does. It takes
`--sets`, `--files`, `--check` and `--write` as the sweep does. In each of the nine selector callbacks (`switch.ts`),
on its candidate:

- the parameter is named for the view (`card` becomes `cardCurrent`; `_card` and a `…Current` name stay) and loses
  its annotation and its casts;
- `x !== context.source`, as the whole or the first condition of a selector's `cardCondition`, a constant ability's
  `matchTarget` or an attack's `attackerCondition`, becomes `excludeSelf: true` where its props take it, and the
  context parameter goes if nothing else uses it (one later among the conditions becomes
  `!cardCurrent.is(context.source)`, which `forceteki/prefer-exclude-self` moves to `excludeSelf` when the sweep
  reaches its set);
- `===` and `!==` become `is()`, and `includes`, `indexOf` compared with -1 or 0 and a `Set`'s `has` become
  `isOneOf()` (a list reached through an optional chain as `list ?? []`, where only the answer's truth is used);
- `getPower()` and the other renamed accessors become the view's members (`power`, …), and `name`, deprecated on
  `Card`, becomes `title`;
- about the card it is attached to, `parentCard === x` becomes `isAttachedTo(x)`, `parentCard.isBase()` and
  `!parentCard.isUnit()` become `isAttachedToBase()`, and `parentCard.controller` becomes `parentCardController`,
  whether written on the card or through the getter as the sweep writes them; about its upgrades,
  `upgrades.includes(x)` becomes `hasUpgrade(x)` and `upgrades.some((upgrade) => upgrade.hasSomeTrait(Trait.X))`
  becomes `hasUpgradeWithTrait(Trait.X)`. Any other read of one of those cards, a reference on the view, goes
  through the getter (`cardStates.getLastKnownProperties(cardCurrent.parentCard).title`), which brings `cardStates`
  into scope as the sweep does. A setup method whose `cardStates` the switch leaves unused loses it;
- the lists of its abilities become the view's questions: `canRegisterTriggeredAbilities()` with
  `getWhenDefeatedAbilities().length > 0` becomes `hasWhenDefeatedAbility()`, with
  `getTriggeredAbilities().some((ability) => ability.isWhenPlayed)` becomes `hasWhenPlayedAbility()`, and the four
  tests for no constant, action or triggered ability and no keyword become `!hasAnyAbility()`.
  `getTriggeredAbilities().some((ability) => ability.isWhenDefeated)` becomes `hasWhenDefeatedAbility()` too, and is
  listed for a check: the two differ for a combined When Played/When Defeated ability while an effect removes When
  Defeated abilities;
- handed to a call that takes a reference (a watcher's query, `canAttach`), it is handed its `ref`, and
  `query(card, card.inPlayId)` becomes `query(card.ref)`.

An upgrade's attach condition is asked about a card too, `context.attachTarget` in `setAttachCondition`, which becomes
the current view of a unit in play or a base (`IAttachCardContext` in `server/game/Interfaces.ts`). The switch makes
the same changes there, but for the first two: the context's property keeps its name, and an attach condition takes
no `excludeSelf`.

What it cannot rewrite safely it lists for a hand fix in `build/lki-codemod/switch-report.md` rather than guessing:
the candidate handed to anything else (a helper that takes a card, one that takes it untyped and so would compile with
a view, a constructor, a list), kept in a variable, given on by `?:`, `??`, `||` or `&&`, annotated with a type other
than `Card`, read in a way the views do not have, asked what it is as an object (`instanceof`, `in`, indexing it), in
parentheses alone, compared with `Object.is`, or searched for from a position (`includes(card, 1)`), which `isOneOf()`
does not take; and a read through a related card that the getter's view has only after a guard. `--check` and
`--write` also type-check the changed files against views: while the engine's `Candidate` and `attachTarget` are still
the placeholder `Card`, the check gives them the views in memory (`withViewCandidates`), so the errors are the ones the
change will meet. The report lists them, and apart from them, with a count for each callback, the errors in callbacks
the engine still hands a card (`attackerCondition`, …), whose declarations switch with the engine. A callback in named
`targetResolvers`, or in a nested `ifYouDo` or `then`, gets the widest view, as its filters are not inferred there, so
an in-play read in one needs a guard by hand.

A switched file is stable: a second switch changes nothing, and the sweep, which leaves a view as it is, leaves a swept
file as it is after the switch, apart from the notes the next paragraph lists.

Left for the switch PR: once a candidate is a view, a card-valued member compared with it goes through `is()`
(`card === context.source.parentCard` becomes `cardCurrent.is(context.source.parentCard)`), which takes a reference.
The sweep still classes an argument of `is()`, `isOneOf()`, `isAttachedTo()` or `hasUpgrade()` as a use of a card, so
the switch PR teaches it that one on a view goes through the view, as a reference. The notes the sweep wrote on those
members as compared with cards (Shield, Boba Fett's Armor) are then stale, and so are both files' notes on
`context.source.isUpgrade()`, a check kept only to narrow the card for that member, which the sweep then moves onto
the view. The codemod only adds notes, so that PR removes them, their final-form lines with them. The switch also
leaves a note quoting the candidate by its old name: Moff Gideon's quotes `card.activeAttack?.getSingleTarget().isUnit()`,
the switched code reads `cardCurrent.activeAttack?…`, and the sweep, which finds a note by the read it quotes, writes a
second note above it (the only such file in SOR and SHD). That PR renames the candidate in the quote and in the note's
final-form line.

## Tests

Each fixture in `fixtures/` is an input card (`*.input.ts`) and its expected output (`*.expected.ts`), loaded into
the project as `server/game/cards/__codemod_fixtures__/` so that they type-check against the engine. Each input must
compile as written. The test runs the analysis and the type-check loop, formats the result with ESLint's fixes, and
compares it with the expected output. An expected output that starts with `// skipped:` is for a file the codemod
leaves. Then it runs the codemod again over every output and fails if anything changes, so a rerun over a swept set
is safe.

Fixtures named `Switch…` are the switch's. The test switches each input, formats it, and type-checks it against
views, mapping `Candidate` and `attachTarget` in memory as `--check` does. The expected output starts with what the
switch lists for a hand fix (`// hand fix, input line N: …`) and then the output's compile errors
(`// against views, line N: …`, at their line in the expected file). An output must compile wherever the switch
lists nothing, so a fixture with errors and no hand fix fails. Then the test switches every output again, and sweeps
each output whose input the sweep leaves as it is: neither may change anything.

CI runs the tests and `lki-codemod-swept` (the `lki-codemod` job in `.github/workflows/pullrequest.yml`).
