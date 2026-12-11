import type { IAbilityHelper } from '../../../AbilityHelper';
import type { INonLeaderUnitAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../../core/card/NonLeaderUnitCard';
import { EntryType, Trait, WildcardCardType } from '../../../core/Constants';
import { TextHelper } from '../../../core/utils/TextHelper';

export default class AaylaSecuraLetItGuideYou extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return {
            id: 'aayla-secura#let-it-guide-you-id',
            internalName: 'aayla-secura#let-it-guide-you',
        };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addOnAttackAbility({
            title: `The next ${TextHelper.Trait.Jedi} unit you play this phase enters play ready`,
            immediateEffect: AbilityHelper.immediateEffects.forThisPhasePlayerEffect({
                effect: AbilityHelper.ongoingEffects.unitsEnterPlayReady({
                    cardTypeFilter: WildcardCardType.Unit,
                    entryType: EntryType.Played,
                    limit: AbilityHelper.limit.perPlayerPerGame(1),
                    match: (unit) => unit.hasSomeTrait(Trait.Jedi),
                }),
            })
        });
    }
}
