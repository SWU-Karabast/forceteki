import type { IAbilityHelper } from '../../../AbilityHelper';
import type { IUpgradeAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { UpgradeCard } from '../../../core/card/UpgradeCard';
import type { ICardStateGetter } from '../../../core/lki/CardStateGetter';

export default class Traitorous extends UpgradeCard {
    protected override getImplementationId() {
        return {
            id: '8055390529',
            internalName: 'traitorous'
        };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addTriggeredAbility({
            title: 'Take control of attached unit',
            when: {
                // LKI migration, temporary: `event.parentCard.isNonLeaderUnit()` and `event.parentCard.cost` stay on the live card: the codemod cannot tell that `event.parentCard` is a card.
                // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(event.parentCard).isNonLeaderUnit()` and `cardStates.getLastKnownProperties(event.parentCard).asCosted().cost`.
                onUpgradeAttached: (event, context) => event.upgradeCard === context.source &&
                  event.parentCard.isNonLeaderUnit() &&
                  event.parentCard.cost <= 3,
            },
            immediateEffect: AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({
                target: context.event.parentCard,
                newController: cardStates.getLastKnownProperties(context.source).controller
            }))
        });

        registrar.addTriggeredAbility({
            title: 'That unit’s owner takes control of it',
            when: {
                onUpgradeUnattached: (event, context) => event.upgradeCard === context.source,
            },
            immediateEffect: AbilityHelper.immediateEffects.takeControlOfUnit((context) => ({
                target: context.event.parentCard,
                // LKI migration, temporary: `context.event.parentCard.owner` stays on the live card: the codemod cannot tell that `context.event.parentCard` is a card.
                // D-40 moves it onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.event.parentCard).owner`.
                newController: context.event.parentCard.owner,
                excludeLeaderUnit: false
            }))
        });
    }
}
