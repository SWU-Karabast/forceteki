# Forceteki card & test authoring guide

Deep, copy-paste reference for implementing cards and writing their specs. The repo `CLAUDE.md`
(auto-loaded) covers commands, architecture, gotchas, and conventions — read it first. This file
holds the fuller templates and API surface that the card-implementer / card-test-writer / test-auditor
agents consume on demand.

---

## Implementing cards

### File layout

```
server/game/cards/<SET>/<type>/CardName.ts
test/server/cards/<SET>/<type>/CardName.spec.ts
```

Sets: `01_SOR`, `02_SHD`, `03_TWI`, `04_JTL`, `05_LOF`, etc. Types: `units`, `upgrades`, `events`, `leaders`.

### Card class hierarchy

Cards use TypeScript mixin composition. Primary base classes:

- `NonLeaderUnitCard` — standard units
- `LeaderUnitCard` — leaders (two-sided; `setupLeaderSideAbilities` + `setupLeaderUnitSideAbilities`). Extend `LeaderUnitCard`, never `LeaderCard`.
- `UpgradeCard` — upgrades
- `EventCard` — events
- `BaseCard` — bases
- `TokenUnitCard`, `TokenUpgradeCard` — tokens

Property mixins (`WithUnitProperties`, `WithCost`, `WithDamage`, etc.) compose behavior onto these base classes.

### Card template

```typescript
import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class CardName extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '1234567890',          // from test/json/_cardMap.json
            internalName: 'card-name#subtitle'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({ ... });
        registrar.addConstantAbility({ ... });
        registrar.addActionAbility({ ... });
    }
}
```

**Do not import `AbilityHelper`** — it is injected as the second parameter to `setupCardAbilities`.
Importing it directly will cause issues. The third, `cardStates`, is only needed by a card that reads a card.

### Reading a card

Card code reads a card's members through the card state getter, `cardStates`, rather than on the `Card`
(the LKI migration; the codemod is rewriting existing cards to this, two sets at a time):

| Read | Write |
|---|---|
| a characteristic: title, traits, aspects, cost, power, damage, controller, … | `cardStates.getLastKnownProperties(card).title` |
| where a card is: `zoneName`, `zone`, `isInPlay()`, `isAttached()`, `isResource()`, the attack members | `cardStates.getCurrentProperties(card).zoneName` |
| a selector's candidate (`cardCondition`, `matchTarget`, `attackerCondition`, …), an attach condition's `context.attachTarget`, or a card card code takes from a zone itself (a zone helper's `condition`, a callback or loop over a zone's cards), every read | directly for now (D-40: they become current views, which the codemod converts), as the card it is now: `card.cost` |

- `getPower()`, `getHp()`, `getPrintedPower()`, `getPrintedHp()` and `getType()` are `power`, `hp`,
  `printedPower`, `printedHp` and `type` on the views.
- A unit's members need `asUnit()` (or an `isUnit()` check on a local holding the view), and in-play
  members (`power`, `hp`, `damage`, `exhausted`, `upgrades`, an upgrade's `parentCard`) need `asInPlay()`.
- `parentCard`, `upgrades` and the other card-valued members are references on the views: read each
  through the getter in turn (`cardStates.getLastKnownProperties(view.parentCard).title`). To hand the
  card to a system, take the member from the `Card` itself for now (D-40: systems accept references).
- The card stays a `Card` for now (D-40: it becomes a reference or a view, and the codemod converts it):
  compare it and pass it to systems and helpers as it is. A helper that reads a card takes `cardStates` as
  a parameter.
- A card reached through a candidate (`card.parentCard`) is not a candidate: read it through the getter.

Every case, before and after, is in `long-term-project-docs/lki-migration-guide.md`. Comments marked
`LKI migration, temporary:` flag what the codemod leaves on the live card for now; do not copy those
patterns into new code.

**Base class selection:**

| Card type | Base class | Import path |
|-----------|-----------|-------------|
| Standard unit | `NonLeaderUnitCard` | `../../../core/card/NonLeaderUnitCard` |
| Leader | `LeaderUnitCard` | `../../../core/card/LeaderUnitCard` |
| Upgrade | `UpgradeCard` | `../../../core/card/UpgradeCard` |
| Event | `EventCard` | `../../../core/card/EventCard` |

**Registrar method reference:**

- `registrar.addTriggeredAbility({ title, when, optional?, targetResolvers?, immediateEffect, ... })`
- `registrar.addConstantAbility({ title, condition?, matchTarget, ongoingEffect })`
- `registrar.addActionAbility({ title, cost, optional?, targetResolvers?, immediateEffect, ... })`

### Leaders

Leaders override `setupLeaderSideAbilities(registrar, AbilityHelper, cardStates)` for the horizontal leader side
and `setupLeaderUnitSideAbilities(registrar, AbilityHelper, cardStates)` for the deployed unit side (both required).
**Shared ability props between both sides must be built from a method call, not a class field** — the
props object is mutated during setup, so a shared field object causes bugs.

### Keywords

Keywords are parsed from card data automatically — do **not** write `registrar` calls for printed
keywords (Saboteur, Overwhelm, Sentinel, Shielded, Ambush, Raid, Grit, Restore, etc.). Exceptions that
DO require implementation:

1. **Conditionally granted keywords** ("this unit gains Sentinel while upgraded") — `registrar.addConstantAbility`
   using `AbilityHelper.ongoingEffects.grantKeyword(...)`.
2. **Bounty / Coordinate** — embed an ability definition and must be explicitly registered. Rare; find an example.

### Ability helpers

Reachable from the injected `AbilityHelper`:

- `AbilityHelper.immediateEffects.*` → `GameSystem` implementations (damage, defeat, draw, exhaust, …) in
  `server/game/gameSystems/` (`GameSystemLibrary.ts`). Each has `canAffect()` (called repeatedly; must
  return true *every* time for the target to be legal) and `eventHandler()`. First place to debug an
  ability that triggers but does nothing.
- `AbilityHelper.ongoingEffects.*` → `OngoingEffectLibrary.ts`; used by constant abilities; apply/remove is automatic.
- `AbilityHelper.costs.*` → `CostLibrary.ts`.
- `AbilityHelper.stateWatchers.*` → phase-scoped event history (`StateWatcherLibrary.ts`); declare watchers
  in `setupStateWatchers(registrar, AbilityHelper)`.

---

## Writing tests

### Test template

```typescript
describe('Card Name: Subtitle', function() {
    integration(function(contextRef) {
        describe('its ability', function() {
            beforeEach(async function() {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['card-name'],
                        groundArena: ['wampa'],
                        leader: { card: 'some-leader', deployed: true }
                    },
                    player2: {
                        spaceArena: ['cartel-spacer']
                    }
                });
            });

            it('should do X', function() {
                const { context } = contextRef;
                context.player1.clickCard(context.cardName);
                expect(context.player1).toBeAbleToSelectExactly([context.wampa, context.cartelSpacer]);
                context.player1.clickCard(context.wampa);
                expect(context.wampa).toBeInZone('discard');
            });
        });
    });
});
```

### Key test APIs

**Setup:** `contextRef.setupTestAsync(options)` — always `await`ed. Only one call per test case (the harness
throws if both a `beforeEach` and the body call it).

**Card references:** auto-referenced on `context` in camelCase by internal name (`cartel-spacer` →
`context.cartelSpacer`). Always available: `context.p1Base`, `context.p2Base`, `context.p1Leader`,
`context.p2Leader`. Duplicate identical names generate no prop — use `player.findCardByName()` /
`findCardsByName()`. (See `test-conventions/conventions_card_naming.md` for the subtitle rule.)

**Player actions:** `player.clickCard(card)`, `player.clickPrompt(text)`, `player.passAction()`,
`player.setResourceCount(n)`.

**Leader deploys and Plot:** a player who deploys a leader with Plot cards in their resources first chooses
which of them to reveal, and only revealed cards can be played using Plot off that deploy. Follow such a
deploy with `player.revealPlotCards([...])` (`[]` reveals none); it also clicks through the opponent's view
of the revealed cards. A deploy with no card that can be played using Plot goes straight on, with no prompt.

**Assertions:**
- `expect(card).toBeInZone('discard')` — prefer over `card.zoneName`
- `expect(player).toBeAbleToSelectExactly([...])` — exact selectable card set
- `expect(card).toHaveExactUpgradeNames([...])` — upgrades on a card
- `expect(player).toHavePrompt(text)`, `toHaveEnabledPromptButton(text)`
- `expect(player).toHavePassAbilityButton`, `toHavePassAbilityPrompt`
- `expect(player).toBeActivePlayer()`
- `expect(card.damage).toBe(n)` — prefer attacking `p2Base` when asserting damage/power output, since a
  defeated unit no longer shows counters

**Phase helpers:** `this.moveToNextActionPhase()` — fast-forward through regroup.

**Gold-standard example:** `test/server/cards/07_LAW/units/VermillionQirasAuctionHouse.spec.ts`.

### Coverage guidance

- One `describe` per ability, one `it` per case. Happy path + negative cases + edge cases.
- Printed keywords do not need their own test cases — they're covered by the keyword's own suite. Only test
  a keyword when it's the specific interaction under test.
- When unsure about prompt text, trigger ordering, or timing windows, consult `swu-rules-expert` before
  writing the assertion — a wrong assertion is worse than a missing one.

---

## Key conventions

- **`context.source` over `this`:** in ability handlers use `context.source` / `context.player`, not `this` /
  `this.controller`, to get the correct card/player at resolution time.
- **Upgrade abilities:** when a gained ability targets the attached card, `context.source` is the _attached
  unit_, not the upgrade.
- **State watchers:** record the _acting player_ at event time (e.g., `playedBy`), not `controller`, which may
  change via control-switching effects.
- **`override` keyword:** all overrides must be `public override` / `protected override` (`noImplicitOverride`).
- **`import type`:** all type-only imports must use `import type` (ESLint-enforced).
- **Custom lint rules** (`server/game/**`): `no-raw-token-text` (use `TextHelper` constants, never raw
  aspect/trait/keyword/cost strings), `state-ref-array-requires-istatearray`, `no-event-generated-tokens`
  (read `resolvedEvents[...]?.generatedTokens`).
