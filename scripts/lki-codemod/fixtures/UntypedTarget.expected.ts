// `ifYouDoContext.target` is untyped and may be missing, so its local is only made when it is there. Its type does not
// say it is a unit, so `getPower()` asserts the unit and the in-play guard, as today's call throws on anything else.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class UntypedTarget extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-untyped-target', internalName: 'fixture-untyped-target' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Defeat a friendly unit. If you do, deal damage equal to its power to a unit',
            targetResolver: {
                controller: RelativePlayer.Self,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            },
            ifYouDo: (ifYouDoContext) => {
                const lastKnownTarget = ifYouDoContext.target ? cardStates.getLastKnownProperties(ifYouDoContext.target) : undefined;
                return {
                    title: `Deal ${lastKnownTarget.asUnit().asInPlay().power} damage to a unit named other than ${lastKnownTarget.title}`,
                    targetResolver: {
                        immediateEffect: AbilityHelper.immediateEffects.damage({ amount: lastKnownTarget.asUnit().asInPlay().power })
                    }
                };
            }
        });
    }
}
