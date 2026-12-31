import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { DamageType } from '../../../core/Constants';

export default class RukhThrawnsAssassin extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3280523224',
            internalName: 'rukh#thrawns-assassin',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addTriggeredAbility({
            title: 'Defeat unit being attacked',
            when: {
                // LKI migration, temporary: `event.damageSource.attack.getSingleTarget().isNonLeaderUnit()` stays on the live card: the codemod cannot tell that `event.damageSource.attack.getSingleTarget()` is a card.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.damageSource.attack.getSingleTarget()).isNonLeaderUnit()`.
                onDamageDealt: (event, context) =>
                    event.type === DamageType.Combat &&
                    event.damageSource.attack.attacker === context.source &&
                    event.damageSource.damageDealtBy.includes(context.source) &&
                    event.damageSource.attack.getSingleTarget().isNonLeaderUnit()
            },
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({ target: context.event.damageSource.attack.getSingleTarget() })),
        });
    }
}
