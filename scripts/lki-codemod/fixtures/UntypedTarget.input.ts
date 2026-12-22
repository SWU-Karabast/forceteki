// `ifYouDoContext.target` is untyped and may be missing, so its local is only made when it is there. Its type does not
// say it is a unit, so `getPower()` asserts the unit and the in-play guard, as today's call throws on anything else.
// `name`, which a player has too, stays as it is on `context.target`, which may be a chosen player, and the report
// lists it, as it does a member read on an untyped receiver outside the fixed set.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { RelativePlayer, TargetMode } from '../../core/Constants';

export default class UntypedTarget extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-untyped-target', internalName: 'fixture-untyped-target' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Defeat a friendly unit. If you do, deal damage equal to its power to a unit',
            targetResolver: {
                controller: RelativePlayer.Self,
                immediateEffect: AbilityHelper.immediateEffects.defeat()
            },
            ifYouDo: (ifYouDoContext) => ({
                title: `Deal ${ifYouDoContext.target.getPower()} damage to a unit named other than ${ifYouDoContext.target.title}`,
                targetResolver: {
                    immediateEffect: AbilityHelper.immediateEffects.damage({ amount: ifYouDoContext.target.getPower() })
                }
            })
        });

        registrar.addActionAbility({
            title: 'Choose a player. Draw 2 cards if you chose yourself, or 1 if not',
            targetResolver: {
                mode: TargetMode.Player,
                immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                    target: context.player,
                    amount: context.target.name === context.player.name ? 2 : 1
                }))
            }
        });
    }
}
