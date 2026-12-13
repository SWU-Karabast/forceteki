// A member of `Card` the views do not have stays on the live card, with a note: D-40 gives it a member or a getter call
// before its flip. On a typed card it is one the card's hierarchy declares, not a helper of the card's own class that a
// leader's member shares a name with (`deployed`); on an untyped receiver from the fixed set, a name it declares
// (`getBountyKeywords()` is private there, but an `any` reaches it). The raw `printedPower`, the value before any
// override of the printed attributes, which the views' `printedPower` has, is one too, and its note says so. Not a
// mutator, which no view will have, whether it returns nothing (`exhaust()`) or is named as a change (`takeControl()`,
// which returns whether it took control), nor a member every game object has (`isCard()`), nor a member called on
// `super` as the class overrides it, nor a member a candidate is asked for, which is read directly. Nor a card's
// `name`, which `Card` gives as its title: it is read as the views' `title`.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { KeywordName, RelativePlayer, WildcardCardType } from '../../core/Constants';
import type { ICardStateGetter } from '../../core/lki/CardStateGetter';

export default class MissingMember extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-missing-member', internalName: 'fixture-missing-member' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper, cardStates: ICardStateGetter) {
        registrar.addWhenPlayedAbility({
            title: 'Collect the Bounties of an enemy unit with a When Played ability',
            targetResolver: {
                cardTypeFilter: WildcardCardType.NonLeaderUnit,
                controller: RelativePlayer.Opponent,
                cardCondition: (card) => card.isUnit() && card.getTriggeredAbilities().some((ability) => ability.isWhenPlayed),
                immediateEffect: AbilityHelper.immediateEffects.collectBounty((context) => ({
                    // LKI migration, temporary: `context.target.getBountyKeywords()` stays on the live card: the views do not have it.
                    // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                    // Final form: not known yet: D-40 has not decided its member or getter call.
                    bountyProperties: context.target.isCard() ? context.target.getBountyKeywords().map((bountyKeyword) => bountyKeyword.abilityProps) : [],
                    bountySource: context.target
                }))
            }
        });

        registrar.addActionAbility({
            title: 'Draw a card if this unit still has its printed keywords and is the card it was printed as',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                // LKI migration, temporary: `context.source.internalName` and `context.source.printedKeywords` stay on the live card: the views do not have them.
                // D-40 gives each a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form, roughly: `cardStates.getLastKnownProperties(context.source).internalName`; not known yet for `context.source.printedKeywords`: D-40 has not decided its member or getter call.
                condition: (context) => context.source.internalName === 'fixture-missing-member' && context.source.printedKeywords.some((keyword) => keyword.name === KeywordName.Ambush),
                onTrue: AbilityHelper.immediateEffects.draw()
            })
        });

        registrar.addActionAbility({
            title: 'Draw a card if this unit is still named as it was printed',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => cardStates.getLastKnownProperties(context.source).title === 'Missing Member',
                onTrue: AbilityHelper.immediateEffects.draw()
            })
        });

        registrar.addWhenPlayedAbility({
            title: 'Deal damage equal to this unit\'s printed power to the enemy base',
            immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                target: context.player.opponent.base,
                // LKI migration, temporary: `context.source.printedPower` stays on the live card: it is the value before overrides, which the views do not have.
                // D-40 gives it a member or a getter call before its flip (long-term-project-docs/lki-migration-guide.md, "Other reads left on the live card").
                // Final form: not known yet: D-40 has not decided its member or getter call.
                amount: context.source.printedPower
            }))
        });

        registrar.addActionAbility({
            title: 'Draw a card, if you have not deployed this unit',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => {
                context.source.exhaust();
                return { amount: context.source.takeControl(context.player) && !this.deployed(context) ? 1 : 0 };
            })
        });
    }

    public override getActions() {
        return super.getActions();
    }

    private deployed(context: AbilityContext): boolean {
        return context.player.getArenaUnits().includes(this);
    }
}
