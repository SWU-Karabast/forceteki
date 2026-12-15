import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { CardType } from '../../../core/Constants';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class YellowAcesBomber extends NonLeaderUnitCard {
    public override readonly usesLkiRegistry = true;

    protected override getImplementationId () {
        return {
            id: '6234240452',
            internalName: 'yellow-aces-bomber'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addOnAttackAbility({
            title: 'Deal 2 damage to a base',
            targetResolver: {
                cardTypeFilter: CardType.Base,
                immediateEffect: AbilityHelper.immediateEffects.conditional({
                    condition: (context) => {
                        const lastKnownSource = cardStates.getLastKnownProperties(context.source);
                        return lastKnownSource.wasInPlay() && lastKnownSource.asUnit()
                            .asInPlay()
                            .isUpgraded();
                    },
                    onTrue: AbilityHelper.immediateEffects.damage({ amount: 2 }),
                })
            },
        });
    }
}
