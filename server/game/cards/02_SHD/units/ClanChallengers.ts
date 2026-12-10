import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class ClanChallengers extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3487311898',
            internalName: 'clan-challengers',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `While this unit is upgraded, it gains ${TextHelper.Overwhelm}`,
            condition: (context) => cardStates.getLastKnownProperties(context.source).asUnit()
                .asInPlay()
                .isUpgraded(),
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm)
        });
    }
}
