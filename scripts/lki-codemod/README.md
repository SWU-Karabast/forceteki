# LKI codemod

Step 3.2 of the LKI migration (`long-term-project-docs/lki-redesign-decisions-and-insights.md`). It rewrites card
code's reads of cards to go through the card state getter, so that a card which opts in to last known
information (`usesLkiRegistry`) reads the right moment by default. The card sets are swept two per PR, and the
swept files are reviewed (plan, step 3.2); `long-term-project-docs/lki-migration-guide.md` shows each rewrite before
and after, and how a set is swept. It is re-runnable: a rerun over files it has already swept changes nothing it did
before, so when the codemod changes, the sets already swept are swept again.

```bash
npm run lki-codemod                         # report only: build/lki-codemod/report.md
npm run lki-codemod -- --sets SOR SHD       # limit to some card sets (`SOR`, or the folder `01_SOR`)
npm run lki-codemod -- --files Wampa.ts     # limit to some card files (paths or file names)
npm run lki-codemod -- --check              # transform in memory and type-check, writing nothing; previews in build/lki-codemod/preview/
npm run lki-codemod -- --write              # transform and save, then run eslint --fix on the changed files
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
  … and `match`, a cost adjuster's), or a card a multi-select has selected (the element of a callback over the
  selection, or a card taken from it by its index);
- a card that card code takes from a zone itself: the parameter of a zone helper's `condition`, or the element
  parameter of a callback over a zone's cards: the first, a `reduce`'s second, both of a `sort`'s (F2);
- a parameter of one of the card's own methods that every `this.method(…)` call passes a candidate to, or the
  selection, for a parameter that holds it.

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
  `context.source`, `context.player.base`): `const lastKnownSource = cardStates.getLastKnownProperties(context.source);`
  at the top of the function, and every read of that receiver in the function goes through it. Guards then narrow the local as they
  narrowed the card. The name says the moment: `current…` or `lastKnown…`, numbered only where nested functions would
  otherwise reuse a name.
- **A receiver that may be missing** (anything but a parameter, its `.source` or a player's `.base`: `event.card`,
  `context.target`) gets that local only where the function dereferences it every time it runs (`isEvaluatedOnEveryPath`
  in `plan.ts`: outside any branch, short circuit, loop or nested function, and before any `return`), so the getter at
  the top fails only where today's read failed. Otherwise its reads are written inline where they are, except that a
  guard, which narrows only a local, and an optional read (`target?.title` becomes `lastKnownTarget?.title`) get a
  local made only when the card is there: `const lastKnownTarget = context.target ? cardStates.getLastKnownProperties(context.target) : undefined;`.
- **Inline** for every other receiver (a call, or a chain through a card): `cardStates.getLastKnownProperties(event.card).title`.
- **Narrowing the compiler asks for** is added from the type checker's errors, in forms that keep today's
  behavior, including where today's read throws (plan, step 3.2: "the rewrite must not turn a read that throws
  today into one that does not, or the reverse"):
  - `asUnit()`, `asUpgrade()`, `asInPlay()` where today's read throws on any other card (a missing method, or the
    zone gate);
  - `x.hasCost() && x.cost <= n` around a comparison, `(x.hasCost() && x.cost)` where only its truth matters (a
    condition, `!`, `&&` or `||`, or what a predicate returns: a selector, a `condition`, a `when` handler, a
    `filter` callback), and `(x.hasCost() ? x.cost : undefined)` elsewhere, where today's read is `undefined` on a
    card with no cost (plan, step 3.2, "Where the live-only getter is not identical");
  - the same forms with `canBeExhausted()` for `exhausted` and `canBeDamaged()` for `damage`, `hp`,
    `remainingHp` and the attack members;
  - for an untyped receiver, which gets the reference's overload of `getCurrentProperties`: a `Card` annotation on a
    callback's parameter whose every use is a rewritten read (`(unit: any) =>` becomes `(unit: Card) =>`), and
    otherwise `asSameCopy()` on the view, on the local's declaration or after the inline call. A card is always the
    same copy, so neither changes an answer.
- **A guard kept on the live card:** a kind check (`context.source.isUpgrade()`, `card.isUnit()`, …) that a later live
  access needs, because it narrows the card for a card-valued member used as a card, for passing the card on, or
  for a member the views do not have, stays as it is, and the receiver's other reads are rewritten. A note above
  it, marked `LKI migration, temporary:`, names the use it narrows for (`notes.ts`). A rerun finds the marker and
  does not write it twice.
- **A card-valued read the view cannot give** (its narrowing does not compile, or a read of its value needs the
  current view's members, which a reference has only after `asSameCopy()`) goes back to the live card on its own;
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
(`context.targets.friendlyUnit.damage`). Some of those are cards and some are not, which only a reader can tell.

## Tests

Each fixture in `fixtures/` is an input card (`*.input.ts`) and its expected output (`*.expected.ts`), loaded into
the project as `server/game/cards/__codemod_fixtures__/` so that they type-check against the engine. Each input must
compile as written. The test runs the analysis and the type-check loop, formats the result with ESLint's fixes, and
compares it with the expected output. An expected output that starts with `// skipped:` is for a file the codemod
leaves. Then it runs the codemod again over every output and fails if anything changes, so a rerun over a swept set
is safe. CI runs the tests (`lki-codemod` in `.github/workflows/pullrequest.yml`).
