# LKI codemod

Step 3.2 of the LKI migration (`long-term-project-docs/lki-redesign-decisions-and-insights.md`). It rewrites card
code's reads of cards to go through the card state getter, so that a card which opts in to last known
information (`usesLkiRegistry`) reads the right moment by default. The card sets are swept two per PR, and the
swept files are reviewed (plan, step 3.2); `long-term-project-docs/lki-migration-guide.md` shows each rewrite before
and after, and how a set is swept. It is re-runnable: a rerun over files it has already swept changes nothing it did
before, so when the codemod changes, the sets already swept are swept again (see "Swept sets stay swept").

```bash
npm run lki-codemod                         # report only: build/lki-codemod/report.md
npm run lki-codemod -- --sets SOR SHD       # limit to some card sets (`SOR`, or the folder `01_SOR`)
npm run lki-codemod -- --files Wampa.ts     # limit to some card files (paths or file names)
npm run lki-codemod -- --check              # transform in memory and type-check, writing nothing; previews in build/lki-codemod/preview/
npm run lki-codemod -- --write              # transform and save, then run eslint --fix on the changed files
npm run lki-codemod -- --switch             # the switch of selector candidates to views (D-38), with the options above: build/lki-codemod/switch-report.md
npm run lki-codemod-swept                   # --check over the swept sets (sweptSets.json): fails, naming the files, if it would change any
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
not, and only counts them in the report:

- a selector's candidate: the first parameter of one of the nine selector callbacks (`cardCondition`, `matchTarget`,
  … and `match`, a cost adjuster's), a card a multi-select has selected (the element of a callback or a loop over the
  selection, alone or with the candidate, `selectedCards.concat(card)`, or a card taken from it by its index), or the
  card an upgrade's attach condition is asked about (`context.attachTarget` in `setAttachCondition`);
- a card that card code takes from a zone itself (F2): the parameter of a zone helper's `condition`, or the element of
  a callback over a zone's cards (the first parameter, a `reduce`'s second, both of a `sort`'s) or of a `for … of`
  loop over them, where the cards are the zone's, some of them (`filter`, `slice`, `sort`, …), or a constant that
  holds them;
- a parameter of one of the card's own methods that every `this.method(…)` call passes a candidate to, or the
  selection or a zone's cards, for a parameter that holds them.

A cast or parentheses around a candidate leave it one (`(card as IUnitCard).getPower()`).

A card reached through a candidate (`card.parentCard`) is not one, and its reads go to the views like any other card's.

Exceptions:

- An `isInPlay()` on a receiver whose in-play members (a unit's stats, an upgrade's `parentCard`, …) the same function
  reads from the last-known view is the guard for those reads, so it becomes that view's `wasInPlay()` (plan,
  step 3.2). So does `isAttached()` on a card that can only be an upgrade, which is attached exactly while it is in
  play; a unit that can be a pilot is not, and keeps the current view's. It stays the current view's presence read
  where none of those reads is rewritten.
- `getPower()`, `getHp()`, `getPrintedPower()`, `getPrintedHp()` and `getType()` become `power`, `hp`,
  `printedPower`, `printedHp` and `type`.
- Card-valued members (`upgrades`, `capturedUnits`, `parentCard`, `parentUnit`) are references on the views. One
  whose value is only read in turn goes through the view, and each read of its value through the getter:
  `context.source.parentCard.title` becomes
  `cardStates.getLastKnownProperties(<view>.asUpgrade().asInPlay().parentCard).title`.
  Read in turn means a member of it, `.length`, a `some` or `every` callback that only reads members of its
  element, `.filter(…).length`, a comparison with `null` or `undefined`, or `!` (`readThroughUse` in
  `analysis.ts`). One used as a card (handed to a system, compared with a card) stays on the live card, because
  systems take cards, not references (F7), and so does every card-valued member read on the same receiver in the
  same function. A read through one left live is rewritten like any other read.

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
  it, marked `LKI migration, temporary:`, names the use it narrows for (`notes.ts`). A rerun finds the marker and
  does not write it twice.
- **A card-valued read the view cannot give** (its narrowing does not compile, or a read of its value needs a member
  of the current view that a reference's view has only after `isSameCopy()`) goes back to the live card on its own;
  the receiver's other reads are still rewritten.
- **`cardStates` in scope:** the codemod adds the `cardStates: ICardStateGetter` parameter to `setupCardAbilities`,
  `setupLeaderSideAbilities` and `setupLeaderUnitSideAbilities` where it is missing, and to a helper method that
  reads a card, passing it at the helper's call sites.

## What it leaves, and reports

The report (`build/lki-codemod/report.md`) lists every read it leaves and why; the candidate reads, which it leaves by
design, are only counted. Above each read it leaves it writes a note, marked `LKI migration, temporary:`, that quotes
the read as the code below has it and says why it stays (`notes.ts`); a guard kept on the live card gets the note
described above. A rerun finds a note that quotes the read, on its statement or one around it, and does not write
another.

- Files that create a delayed effect, which spans an action boundary (SC-20), and the cards that have already opted
  in: both are migrated by hand in phase 4. The codemod writes a note above the class of each delayed-effect file
  saying so.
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

The report also lists, without changing them, the members of `Card` read on an `any` receiver outside the fixed set
(`context.targets.friendlyUnit.damage`). Some of those are cards and some are not, which only a reader can tell. The
sweep writes a note by hand above each that is a card, in the form of the codemod's, and does the same for what the
codemod leaves without one: card-valued members used as cards, members the views do not have, reads of the legacy
last-known information and in-play ids compared by hand (the migration guide's "Sweeping a set", step 3).
And it lists the reads it asserted with `asCosted()`, `asDamageable()` or `asExhaustable()` where today's read is
`undefined` on a card without the member (above), so that a reader can confirm the card always has it.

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
that caused it; if it is wrong, fix the codemod.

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
- `getPower()` and the other renamed accessors become the view's members (`power`, …);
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
file as it is after the switch.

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
lists nothing, so a fixture with errors and no hand fix fails. Then the test switches every output again, and sweeps each output whose input the sweep leaves
as it is: neither may change anything.

CI runs the tests and `lki-codemod-swept` (the `lki-codemod` job in `.github/workflows/pullrequest.yml`).
