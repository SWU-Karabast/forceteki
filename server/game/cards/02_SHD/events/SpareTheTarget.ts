import type { IAbilityHelper } from '../../../AbilityHelper';
import { EventCard } from '../../../core/card/EventCard';
import type { IEventAbilityRegistrar } from '../../../core/card/AbilityRegistrationInterfaces';
import { RelativePlayer, WildcardCardType } from '../../../core/Constants';

export default class SpareTheTarget extends EventCard {
    protected override getImplementationId() {
        return {
            id: '5283722046',
            internalName: 'spare-the-target',
        };
    }

    public override setupCardAbilities(registrar: IEventAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.setEventAbility({
            title: 'Return an enemy non-leader unit to its owner\'s hand. Collect that unit\'s Bounties.',
            targetResolver: {
                cardTypeFilter: WildcardCardType.NonLeaderUnit,
                controller: RelativePlayer.Opponent,
                immediateEffect: AbilityHelper.immediateEffects.simultaneous([
                    AbilityHelper.immediateEffects.returnToHand(),
                    AbilityHelper.immediateEffects.collectBounty((context) => {
                        return {
                            // LKI migration, temporary: `context.target.getBountyKeywords()` stays on the live card: the views do not have it.
                            // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                            // Final form: not known yet: D-40 has not decided its member or getter call.
                            bountyProperties: context.target.getBountyKeywords().map((bountyKeyword) => bountyKeyword.abilityProps),
                            bountySource: context.target
                        };
                    })
                ])
            }
        });
    }
}
