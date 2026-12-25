import type { IAbilityHelper } from '../../../AbilityHelper';
import type {
    ILeaderUnitAbilityRegistrar,
    ILeaderUnitLeaderSideAbilityRegistrar
} from '../../../core/card/AbilityRegistrationInterfaces';
import type { AbilityContext } from '../../../core/ability/AbilityContext';
import { LeaderUnitCard } from '../../../core/card/LeaderUnitCard';
import { TargetMode } from '../../../core/Constants';
import type { StateWatcherRegistrar } from '../../../core/stateWatcher/StateWatcherRegistrar';
import type { AttacksThisPhaseWatcher } from '../../../stateWatchers/AttacksThisPhaseWatcher';

export default class AsajjVentressBaldAndBeautiful extends LeaderUnitCard {
    private attacksThisPhaseWatcher: AttacksThisPhaseWatcher;

    protected override getImplementationId() {
        return {
            id: '4854582613',
            internalName: 'asajj-ventress#bald-and-beautiful',
        };
    }

    protected override setupStateWatchers(registrar: StateWatcherRegistrar, abilityHelper: IAbilityHelper): void {
        this.attacksThisPhaseWatcher = abilityHelper.stateWatchers.attacksThisPhase();
    }

    protected override setupLeaderSideAbilities(registrar: ILeaderUnitLeaderSideAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addActionAbility({
            title: 'Attack with a unit. After completing this attack, if the attacker survived, you may ready a resource.',
            cost: [abilityHelper.costs.exhaustSelf()],
            targetResolver: {
                immediateEffect: abilityHelper.immediateEffects.attack()
            },
            then: () => ({
                title: 'Ready a resource',
                optional: true,
                thenCondition: (context) => this.attackerSurvived(context) &&
                  context.game.getPlayers().some((player) => player.exhaustedResourceCount > 0),
                targetResolver: {
                    activePromptTitle: 'Choose a player to ready a resource',
                    mode: TargetMode.Player,
                    immediateEffect: abilityHelper.immediateEffects.readyResources({ amount: 1 })
                }
            })
        });
    }

    protected override setupLeaderUnitSideAbilities(registrar: ILeaderUnitAbilityRegistrar, abilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: 'Ready a resource',
            optional: true,
            targetResolver: {
                mode: TargetMode.Player,
                immediateEffect: abilityHelper.immediateEffects.readyResources({ amount: 1 })
            }
        });
    }

    /**
     * The attacker survived if it is still in play as the same copy. Checks the unit that was the attacker when the
     * attack ended, rather than the unit chosen to attack, since an ability can replace the attacker during the attack
     * (e.g. Asajj Ventress, Death From Above).
     */
    private attackerSurvived(context: AbilityContext): boolean {
        if (context.activeAttackId === undefined) {
            return false;
        }

        const attack = this.attacksThisPhaseWatcher.getAttackEntry(context.activeAttackId);
        return attack != null &&
          attack.finalAttacker.isInPlay() &&
          attack.finalAttacker.inPlayId === attack.finalAttackerInPlayId;
    }
}
