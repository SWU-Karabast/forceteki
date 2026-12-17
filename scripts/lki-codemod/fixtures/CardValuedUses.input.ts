// A card-valued member used as a card stays on the live card (F7), with a note that says how it is used and what
// changes that (D-40): systems that take a reference, after which D-40 moves it onto the view; D-40's flip, which
// compares references; or, for a local, which the codemod does not follow, or any other use (returned), D-40 moving
// it onto the view before its flip. Its value is followed to the system through what hands it on as it is (`??`, a
// branch of `?:`, a cast), from an arrow's body or a factory's `return`. It counts the systems, and a system given
// two cards in an array takes cards. The note of a function's first one says that the card-valued members read on the
// same card elsewhere in it stay live with it, and names that card. A test of its truth is a read, which goes through
// the view, also on either side of `||` whose result is the test, and through a cast or parentheses (a cast to a card
// type does not compile on a reference, and gets the note of a read the rewrite cannot compile). A member whose value
// another read reads needs no note of its own, as the note of that read quotes it (the optional call). One the view
// cannot give where its value is read stays too, with the note of a read the rewrite cannot compile. A note goes
// above an `eslint-disable-next-line` directly above its property, which applies to the line after it.
import type { IAbilityHelper } from '../../AbilityHelper';
import type { AbilityContext } from '../../core/ability/AbilityContext';
import type { IUpgradeAbilityRegistrar } from '../../core/card/AbilityRegistrationInterfaces';
import type { IUnitCard } from '../../core/card/propertyMixins/UnitProperties';
import { UpgradeCard } from '../../core/card/UpgradeCard';
import { RelativePlayer, Trait, WildcardCardType } from '../../core/Constants';

export default class CardValuedUses extends UpgradeCard {
    protected override getImplementationId() {
        return { id: 'fixture-card-valued-uses', internalName: 'fixture-card-valued-uses' };
    }

    public override setupCardAbilities(registrar: IUpgradeAbilityRegistrar, AbilityHelper: IAbilityHelper) {
        registrar.addWhenPlayedAbility({
            title: 'Attack with attached unit',
            immediateEffect: AbilityHelper.immediateEffects.attack((context) => ({
                attacker: context.source.parentCard
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Exhaust attached unit and give it a Shield token, if it is an undamaged Luke Skywalker',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                condition: context.source.parentCard.title === 'Luke Skywalker' && context.source.parentUnit.damage === 0,
                onTrue: AbilityHelper.immediateEffects.simultaneous([AbilityHelper.immediateEffects.exhaust({ target: context.source.parentCard }), AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard })])
            }))
        });

        registrar.addActionAbility({
            title: 'Exhaust attached unit and the unit another upgrade is attached to',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Upgrade,
                immediateEffect: AbilityHelper.immediateEffects.exhaust((context) => ({
                    target: [context.source.parentCard, context.target.parentCard]
                }))
            }
        });

        registrar.addConstantAbility({
            title: 'While attached unit is defending, the attacker gets -1/-0',
            targetController: RelativePlayer.Opponent,
            matchTarget: (card, context) => card.isUnit() && card.isAttacking() && card.activeAttack.getAllTargets().includes(context.source.parentUnit),
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: -1, hp: 0 })
        });

        registrar.addActionAbility({
            title: 'Deal 1 damage to attached unit, or 2 if it is the chosen unit',
            contextTitle: (context) => {
                const parent = context.source.parentCard;
                return `Deal damage to ${parent.title}`;
            },
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({ target: context.source.parentCard, amount: context.target === context.source.parentCard ? 2 : 1 }))
            }
        });

        registrar.addWhenPlayedAbility({
            title: 'Give a Shield token to attached unit, if it is a Mandalorian',
            immediateEffect: AbilityHelper.immediateEffects.conditional((context) => ({
                condition: context.source.parentCard?.hasSomeTrait(Trait.Mandalorian),
                onTrue: AbilityHelper.immediateEffects.giveShield({ target: context.source.parentCard })
            }))
        });

        registrar.addConstantAbilityTargetingAttached({
            title: 'While attached unit has 4 or more upgrades on it, it gets +1/+1',
            condition: (context) => context.source.parentCard.upgrades.length >= 4,
            ongoingEffect: AbilityHelper.ongoingEffects.modifyStats({ power: 1, hp: 1 })
        });

        registrar.addActionAbility({
            title: 'Heal 2 damage from attached unit, or from your base if this upgrade is attached to none',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.heal((context) => ({
                amount: 2,
                target: context.source.parentCard ?? context.player.base
            }))
        });

        registrar.addWhenPlayedAbility({
            title: 'Give an Experience token to attached unit, if you have the initiative',
            immediateEffect: AbilityHelper.immediateEffects.giveExperience((context) => {
                return { target: context.player.hasInitiative() ? context.source.parentCard : [] };
            })
        });

        registrar.addWhenPlayedAbility({
            title: 'Exhaust attached unit',
            immediateEffect: AbilityHelper.immediateEffects.exhaust((context) => ({
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                target: context.source.parentCard as any
            }))
        });

        registrar.addActionAbility({
            title: 'Draw a card if this upgrade is attached to Luke Skywalker',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.conditional({
                condition: (context) => (context.source.parentCard ? context.source.parentCard.title === 'Luke Skywalker' : false),
                onTrue: AbilityHelper.immediateEffects.draw()
            })
        });

        registrar.addActionAbility({
            title: 'Draw a card if this upgrade is attached to a unit',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                amount: (context.source.parentCard as IUnitCard) ? 1 : 0
            }))
        });

        registrar.addActionAbility({
            title: 'Draw a card if this upgrade is attached to a unit or you have the initiative',
            immediateEffect: AbilityHelper.immediateEffects.draw((context) => ({
                amount: context.source.parentCard || context.player.hasInitiative() ? 1 : 0
            }))
        });

        registrar.addActionAbility({
            title: 'Deal 1 damage to a unit, unless this upgrade is attached to it',
            targetResolver: {
                cardTypeFilter: WildcardCardType.Unit,
                immediateEffect: AbilityHelper.immediateEffects.damage((context) => ({
                    amount: context.target !== context.source.parentCard && context.target !== context.source.parentUnit ? 1 : 0
                }))
            }
        });

        registrar.addActionAbility({
            title: 'Defeat attached unit and each upgrade on it',
            cost: AbilityHelper.costs.exhaustSelf(),
            immediateEffect: AbilityHelper.immediateEffects.defeat((context) => ({ target: this.attachedCards(context) }))
        });
    }

    private attachedCards(context: AbilityContext<UpgradeCard>) {
        return [context.source.parentCard, ...context.source.parentCard.upgrades];
    }
}
