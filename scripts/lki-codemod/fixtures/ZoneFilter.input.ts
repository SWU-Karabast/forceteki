// A card that card code takes from a zone itself is read on the current view (F2): a zone helper's `condition`, and
// a callback over a zone's cards.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { Trait } from '../../core/Constants';

export default class ZoneFilter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-zone-filter', internalName: 'fixture-zone-filter' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Draw a card for each Rebel unit you control and each unit in your discard pile',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                amount: context.player.getArenaUnits({ condition: (unit) => unit.hasSomeTrait(Trait.Rebel) }).length +
                  context.player.discardZone.cards.filter((card) => card.isUnit()).length
            }))
        });
    }
}
