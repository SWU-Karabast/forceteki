import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import type { Arena } from '../../../core/Constants';
import { PhaseName, TargetMode, ZoneName } from '../../../core/Constants';

export default class LukeSkywalkerSeeYouAroundKid extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'luke-skywalker#see-you-around-kid-id',
            internalName: 'luke-skywalker#see-you-around-kid',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Exhaust each other unit in an arena',
            targetResolver: {
                mode: TargetMode.Select,
                activePromptTitle: 'Choose an arena',
                // always offer both arenas, so the player can choose one with no units to exhaust
                showUnresolvable: true,
                choices: {
                    ['Space']: this.exhaustOtherUnitsInArena(ZoneName.SpaceArena, AbilityHelper),
                    ['Ground']: this.exhaustOtherUnitsInArena(ZoneName.GroundArena, AbilityHelper),
                }
            }
        });

        registrar.addTriggeredAbility({
            title: 'Defeat this unit',
            when: {
                onPhaseStarted: (context) => context.phase === PhaseName.Regroup
            },
            immediateEffect: AbilityHelper.immediateEffects.defeat()
        });
    }

    private exhaustOtherUnitsInArena(arena: Arena, AbilityHelper: IAbilityHelper) {
        return AbilityHelper.immediateEffects.exhaust((context) => ({
            target: context.game.getPlayers().flatMap((player) => player.getArenaUnits({ arena, otherThan: context.source }))
        }));
    }
}
