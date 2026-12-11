import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';
import { DefeatCardSystem } from '../../../gameSystems/DefeatCardSystem';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class JangoFettRenownedBountyHunter extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '6769342445',
            internalName: 'jango-fett#renowned-bounty-hunter',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: `While attacking a unit with ${TextHelper.Bounty}, this unit gets +3/+0 and gains ${TextHelper.Overwhelm}.`,
            condition: (context) => {
                const sourceCardCurrent = cardStates.getCurrentProperties(context.source);
                return sourceCardCurrent.asUnit().isAttacking() && sourceCardCurrent.asUnit().activeAttack?.targetIsUnit((card) => cardStates.getLastKnownProperties(card).hasSomeKeyword(KeywordName.Bounty));
            },
            ongoingEffect: [AbilityHelper.ongoingEffects.gainKeyword(KeywordName.Overwhelm), AbilityHelper.ongoingEffects.modifyStats({ power: 3, hp: 0 })],
        });

        registrar.addTriggeredAbility({
            title: 'Draw a card',
            when: {
                onCardDefeated: (event, context) =>
                    event.isDefeatedByAttacker && DefeatCardSystem.defeatSourceCard(event) === context.source
            },
            immediateEffect: AbilityHelper.immediateEffects.draw(),
        });
    }
}
