import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { KeywordName, RelativePlayer, WildcardCardType, ZoneName } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class TechSourceOfInsight extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: '3881257511',
            internalName: 'tech#source-of-insight'
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addConstantAbility({
            title: `Each friendly resource gains ${TextHelper.Smuggle}`,
            targetZoneFilter: ZoneName.Resource,
            targetController: RelativePlayer.Self,
            targetCardTypeFilter: WildcardCardType.Any,
            // LKI migration, temporary: `target.cost` and `target.aspects` stay on the live card: the codemod cannot tell that `target` is a card.
            // D-40 moves them onto the view before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
            // Final form, roughly: `targetCurrent.asCosted().cost` and `targetCurrent.aspects`.
            ongoingEffect: AbilityHelper.ongoingEffects.gainKeyword((target) => ({
                keyword: KeywordName.Smuggle,
                cost: target.cost + 2,
                aspects: target.aspects
            }))
        });
    }
}
