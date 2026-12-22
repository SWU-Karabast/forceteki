import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { AbilityRestriction } from '../../../core/Constants';
import { Helpers } from '../../../core/utils/Helpers';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class SabineWrenExplosivesArtist extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3646264648',
            internalName: 'sabine-wren#explosives-artist',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addConstantAbility({
            title: 'Cannot be attacked if friendly units have at least 3 unique aspects',
            condition: (context) => Helpers.countUniqueAspects(cardStates.getLastKnownProperties(context.source).controller.getArenaUnits({ otherThan: context.source })) >= 3,
            ongoingEffect: AbilityHelper.ongoingEffects.cardCannot(AbilityRestriction.BeAttacked)
        });

        registrar.addOnAttackAbility({
            title: 'Deal 1 damage to the defender or a base',
            targetResolver: {
                cardCondition: (card, context) => card.isBase() || context.event.attack.getAllTargets().includes(card),
                immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 1 })
            }
        });
    }
}
