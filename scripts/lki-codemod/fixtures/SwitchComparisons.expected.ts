// Comparisons of the candidate compare copies: `===` and `!==` become `is()`, and asking a list whether it has the
// candidate (`includes`, `indexOf` compared with -1, a `Set`'s `has`) becomes `isOneOf()`. A list reached through
// an optional chain is given as `list ?? []` where only the answer's truth is used.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { INonLeaderUnitAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { Card } from '../../core/card/Card';
import { NonLeaderUnitCard } from '../../core/card/NonLeaderUnitCard';
import { EventName, TargetMode, Trait, WildcardCardType } from '../../core/Constants';

export default class SwitchComparisons extends NonLeaderUnitCard {
    protected override getImplementationId() {
        return { id: 'fixture-switch-comparisons', internalName: 'fixture-switch-comparisons' };
    }

    public override setupCardAbilities(registrar: INonLeaderUnitAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Exhaust two units',
            targetResolvers: {
                first: {
                    cardTypeFilter: WildcardCardType.Unit,
                    immediateEffect: AbilityHelper.immediateEffects.exhaust()
                },
                second: {
                    cardTypeFilter: WildcardCardType.Unit,
                    cardCondition: (cardCurrent, context) => !cardCurrent.is(context.targets.first),
                    immediateEffect: AbilityHelper.immediateEffects.exhaust()
                }
            }
        });

        registrar.addOnAttackAbility({
            title: 'Give an Experience token to a friendly Rebel unit other than this one',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => cardCurrent.isUnit() && !cardCurrent.is(this) && cardCurrent.isOneOf(context.player.getArenaUnits({ trait: Trait.Rebel })),
                immediateEffect: AbilityHelper.immediateEffects.giveExperience()
            }
        });

        registrar.addWhenDefeatedAbility({
            title: 'Deal 1 damage to a unit an opponent does not control',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => cardCurrent.isUnit() && !cardCurrent.isOneOf(context.player.opponent.getArenaUnits()),
                immediateEffect: AbilityHelper.immediateEffects.damage({ amount: 1 })
            }
        });

        registrar.addActionAbility({
            title: 'Exhaust up to 2 units with different names, other than a captured unit or a unit chosen this phase',
            targetResolver: {
                mode: TargetMode.UpTo,
                numCards: 2,
                cardTypeFilter: WildcardCardType.Unit,
                cardCondition: (cardCurrent, context) => !cardCurrent.isOneOf(this.capturedCardsFromContext(context)) && !cardCurrent.isOneOf(this.chosenUnits(context) ?? []),
                multiSelectCardCondition: (cardCurrent, selectedCards) => selectedCards.every((selectedCard) => cardCurrent.is(selectedCard) || selectedCard.title !== cardCurrent.title),
                immediateEffect: AbilityHelper.immediateEffects.exhaust()
            }
        });
    }

    private capturedCardsFromContext(context: AbilityContext): Set<Card> {
        return new Set(context.events.filter((event) => event.name === EventName.OnCardCaptured).map((event) => event.card));
    }

    private chosenUnits(context: AbilityContext): Card[] | undefined {
        return context.targets.chosenUnits;
    }
}
