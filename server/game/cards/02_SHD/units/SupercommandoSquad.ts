import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class SupercommandoSquad extends NonLeaderUnitCard {
    protected override getImplementationId () {
        return {
            id: '4341703515',
            internalName: 'supercommando-squad'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'Gain sentinel while upgraded',
            condition: (context) => cardStates.getLastKnownProperties(context.source).asUnit()
                .asInPlay()
                .isUpgraded(),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Sentinel)
        });
    }
}
