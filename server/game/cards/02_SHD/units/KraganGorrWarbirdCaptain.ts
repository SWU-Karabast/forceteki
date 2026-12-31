import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';

export default class KraganGorrWarbirdCaptain extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '7674544152',
            internalName: 'kragan-gorr#warbird-captain'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'Give a Shield token to a friendly unit in the same arena as the attacker',
            when: {
                onAttackDeclared: (event, context) => event.attack.getAllTargets().includes(context.player.base),
            },
            targetResolver: {
                // LKI migration, temporary: `context.event.attackerLastKnownInformation.arena` reads the legacy last-known information, which the getter replaces.
                // Phase 4 reads it through the getter instead (long-term-project-docs/lki-migration-guide.md, "The legacy last-known information").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.event.attack.attacker).arena`.
                cardCondition: (card, context) =>
                    card.controller === context.player &&
                    card.zoneName === context.event.attackerLastKnownInformation.arena,
                immediateEffect: AbilityHelper.immediateEffects.giveShield()
            }
        });
    }
}
