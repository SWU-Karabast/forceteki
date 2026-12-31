import type { AbilityContext } from '../core/ability/AbilityContext';
import { DamageType, RelativePlayer, WildcardCardType, WildcardZoneName, ZoneName } from '../core/Constants';
import type { CardTargetSystem } from '../core/gameSystem/CardTargetSystem';
import type { ICost } from '../core/cost/ICost';
import { GameSystemCost } from '../core/cost/GameSystemCost';
import { MetaActionCost } from '../core/cost/MetaActionCost';
import type { InPlayCard } from '../core/card/baseClasses/InPlayCard';
import { DefeatCardSystem } from '../gameSystems/DefeatCardSystem';
import { DiscardSpecificCardSystem } from '../gameSystems/DiscardSpecificCardSystem';
import { DamageSystem } from '../gameSystems/DamageSystem';
import { MoveCardSystem } from '../gameSystems/MoveCardSystem';
import { SelectCardSystem, type ISelectCardProperties } from '../gameSystems/SelectCardSystem';
import { ExhaustSystem } from '../gameSystems/ExhaustSystem';
import type { IAttackableCard } from '../core/card/CardInterfaces';
import { AbilityResourceCost } from './AbilityResourceCost';
import { UseTheForceSystem } from '../gameSystems/UseTheForceSystem';
import { DiscardCardsFromHandSystem } from '../gameSystems/DiscardCardsFromHandSystem';
import type { Player } from '../core/Player';
import { DiscardFromDeckSystem } from '../gameSystems/DiscardFromDeckSystem';
import type { CardTypeFilterValue, DefaultCardTypeFilter, DefaultZoneFilter, ZoneFilterValue } from '../TargetInterfaces';
import { type DistributiveOmit } from '../core/utils/Helpers';
import { ReadySystem } from '../gameSystems/ReadySystem';

type SelectCostProperties<
    TContext extends AbilityContext = AbilityContext,
    TType extends CardTypeFilterValue = CardTypeFilterValue,
    TZone extends ZoneFilterValue = ZoneFilterValue
> = DistributiveOmit<ISelectCardProperties<TContext, TType, TZone>, 'immediateEffect'>;

// TODO: we need to update the various cost generators to automatically inject { isCost: true } using additionalProperties so we don't have
// to do it explicitly in each method. However, that requires doing a pass to make sure that additionalProperties is being respected everywhere.
export function getSelectCost<TContext extends AbilityContext = AbilityContext>(
    immediateEffect: CardTargetSystem<TContext>,
    properties: SelectCostProperties<TContext>,
    activePromptTitle: string | ((context: TContext) => string)
) {
    return new MetaActionCost<TContext>(
        new SelectCardSystem({ immediateEffect, ...properties, isCost: true }),
        activePromptTitle
    );
}

/**
 * Cost in which a player must pay a resource cost to activate an ability. Can be reduced by specific effects such as Starhawk.
 * IMPORTANT: this must be used _only_ for the cost part of an ability, not an effect.
 * For example, it should not be used for In Debt to Crimson Dawn.
 */
export function abilityActivationResourceCost<TContext extends AbilityContext = AbilityContext>(amount: number): ICost<TContext> {
    return new AbilityResourceCost(amount);
}

/**
 * Cost that will exhaust the card that initiated the ability.
 */
export function exhaustSelf<TContext extends AbilityContext = AbilityContext>(): ICost<TContext> {
    return new GameSystemCost<TContext>(new ExhaustSystem<TContext>({ isCost: true }));
}

/**
 * Cost that will exhaust a unit
 */
export function exhaustFriendlyUnit<TContext extends AbilityContext = AbilityContext>(): ICost<TContext> {
    return getSelectCost(new ExhaustSystem<TContext>({ isCost: true }), { controller: RelativePlayer.Self, cardTypeFilter: WildcardCardType.Unit }, 'Choose a friendly unit to exhaust');
}

/**
 * Cost that will ready an exhausted enemy unit
 */
export function readyEnemyUnit<TContext extends AbilityContext = AbilityContext>(): ICost<TContext> {
    return getSelectCost(
        new ReadySystem<TContext>({ isCost: true }),
        {
            controller: RelativePlayer.Opponent,
            cardTypeFilter: WildcardCardType.Unit
        },
        'Choose an exhausted enemy unit to ready'
    );
}

// /**
//  * Cost that will sacrifice the card that initiated the ability.
//  */
// export function sacrificeSelf(): Cost {
//     return new GameSystemCost(GameSystems.sacrifice());
// }

/**
 * Cost that requires defeating a card that matches the passed condition
 * predicate function.
 */
export function defeat<
    TContext extends AbilityContext = AbilityContext,
    TType extends CardTypeFilterValue = DefaultCardTypeFilter,
    TZone extends ZoneFilterValue = DefaultZoneFilter
>(properties: SelectCostProperties<TContext, TType, TZone>): ICost<TContext> {
    return getSelectCost(new DefeatCardSystem<TContext>({ isCost: true }), properties, 'Choose a card to defeat');
}

/**
 * Cost that requires defeating a specific card.
 */
export function defeatSpecific<TContext extends AbilityContext = AbilityContext>(target: InPlayCard): ICost<TContext> {
    return new GameSystemCost<TContext>(new DefeatCardSystem<TContext>({ target, isCost: true }));
}

/**
 * Cost that requires defeating the card that initiated the ability
 */
export function defeatSelf<TContext extends AbilityContext = AbilityContext>(): ICost<TContext> {
    return new GameSystemCost<TContext>(new DefeatCardSystem<TContext>({ isCost: true }));
}

export function useTheForce<TContext extends AbilityContext = AbilityContext>(): ICost<TContext> {
    return new GameSystemCost<TContext>(new UseTheForceSystem<TContext>({ isCost: true }));
}

/**
 * Cost that requires discard a card from hand that matches the passed condition predicate function.
 */
export function discardCardFromOwnHand<
    TContext extends AbilityContext = AbilityContext,
    TType extends CardTypeFilterValue = DefaultCardTypeFilter
>(properties: SelectCostProperties<TContext, TType, ZoneName.Hand> = {}): ICost<TContext> {
    return getSelectCost(new DiscardSpecificCardSystem<TContext>({ isCost: true }), { ...properties, zoneFilter: ZoneName.Hand, controller: RelativePlayer.Self }, 'Choose a card to discard');
}

/**
 * Cost that requires discarding multiple cards from the hand.
 */
export function discardCardsFromOwnHand<TContext extends AbilityContext = AbilityContext>(amount: number, targetPlayer: Player): ICost<TContext> {
    return new GameSystemCost<TContext>(new DiscardCardsFromHandSystem<TContext>({ isCost: true, amount: amount, target: targetPlayer }));
}

/**
 * Cost that requires discarding cards from the top of the deck.
 */
export function discardFromOwnDeck<TContext extends AbilityContext = AbilityContext>(amount: number = 1): ICost<TContext> {
    return new GameSystemCost<TContext>(new DiscardFromDeckSystem<TContext>((context) => ({ isCost: true, amount, target: context.player })));
}

/**
 * Cost that requires dealing the given amount of damage to a card that matches
 * the passed condition predicate function.
 */
export function dealDamage<
    TContext extends AbilityContext = AbilityContext,
    TType extends CardTypeFilterValue = DefaultCardTypeFilter,
    TZone extends ZoneFilterValue = DefaultZoneFilter
>(amount: number, properties: SelectCostProperties<TContext, TType, TZone>): ICost<TContext> {
    return getSelectCost(new DamageSystem<TContext>({ type: DamageType.Ability, amount: amount, isCost: true }), properties, `Choose a card to deal ${amount} damage to`);
}

/**
 * Cost that requires dealing the given amount of damage to the specified target.
 */
export function dealDamageSpecific<TContext extends AbilityContext = AbilityContext>(amount: number, target: IAttackableCard): ICost<TContext> {
    return new GameSystemCost<TContext>(new DamageSystem<TContext>({ type: DamageType.Ability, amount: amount, target, isCost: true }));
}

/**
 * Cost that will return to hand from the play area the card that initiated the ability
 */
export function returnSelfToHandFromPlay<TContext extends AbilityContext = AbilityContext>(): ICost<TContext> {
    return new GameSystemCost<TContext>(new MoveCardSystem({ isCost: true, destination: ZoneName.Hand }));
}

export function returnToHandFromPlay<
    TContext extends AbilityContext = AbilityContext,
    TType extends CardTypeFilterValue = DefaultCardTypeFilter
>(properties: SelectCostProperties<TContext, TType, WildcardZoneName.AnyArena>): ICost<TContext> {
    return getSelectCost(
        new MoveCardSystem({ isCost: true, destination: ZoneName.Hand }),
        { ...properties, zoneFilter: WildcardZoneName.AnyArena },
        'Choose a card to return to hand'
    );
}

// /**
//  * Cost that will return a selected card to hand from any area which matches the passed condition
//  * @deprecated This has not yet been tested
//  */
// export function returnToHand(properties: SelectCostProperties): ICost {
//     return getSelectCost(GameSystems.returnToHand(), properties, 'Select card to return to hand');
// }

// /**
//  * Simplified version of {@link returnToHand} that will return a selected card to hand from the
//  * play area which matches the passed condition
//  * @deprecated This has not yet been tested
//  */
// export function returnToHandFromPlay(properties: SelectCostProperties): ICost {
//     return getSelectCost(GameSystems.returnToHandFromPlay(), properties, 'Select card to return to hand');
// }

// /**
//  * Cost that will return a selected card to the appropriate deck which matches the passed
//  * condition.
//  */
// export function returnToDeck(properties: ReturnToDeckProperties & SelectCostProperties): Cost {
//     return getSelectCost(GameSystems.returnToDeck(properties), properties, 'Select card to return to your deck');
// }

// /**
//  * Cost that will return to hand the card that initiated the ability.
//  */
// export function returnSelfToHand(): Cost {
//     return new GameSystemCost(GameSystems.returnToHand());
// }

// /**
//  * Cost that will shuffle a selected card into the relevant deck which matches the passed
//  * condition.
//  * @deprecated This has not yet been tested
//  */
// export function shuffleIntoDeck(properties: SelectCostProperties): ICost {
//     return getSelectCost(
//         GameSystems.moveCard({ destination: ZoneName.Deck, shuffle: true }),
//         properties,
//         'Select card to shuffle into deck'
//     );
// }

// /**
//  * Cost that requires discarding a specific card.
//  */
// export function discardCardSpecific(cardFunc: (context: AbilityContext) => BaseCard): Cost {
//     return new GameSystemCost(GameSystems.discardCard((context) => ({ target: cardFunc(context) })));
// }

// /**
//  * Cost that requires discarding itself from hand.
//  */
// export function discardSelf(): Cost {
//     return new GameSystemCost(GameSystems.discardCard((context) => ({ target: context.source })));
// }

// /**
//  * Cost that requires discarding a card to be selected by the player.
//  */
// export function discardCard(properties?: SelectCostProperties): Cost {
//     return getSelectCost(
//         GameSystems.discardCard(),
//         Object.assign({ zone: ZoneName.Hand, mode: TargetMode.Exactly }, properties),
//         (properties?.numCards ?? 0) > 1 ? `Select ${properties.numCards} cards to discard` : 'Select card to discard'
//     );
// }

// /** @deprecated This has not yet been tested */
// export function discardTopCardsFromDeck(properties: { amount: number; }): ICost {
//     return {
//         getActionName: (context) => 'discardTopCardsFromDeck',
//         getCostMessage: (context) => ['discarding {0}'],
//         canPay: (context) => context.player.deck.size() >= 4,
//         resolve: (context) => {
//             context.costs.discardTopCardsFromDeck = context.player.deck.first(4);
//         },
//         pay: (context) => {
//             for (const card of context.costs.discardTopCardsFromDeck as Card[]) {
//                 card.controller.moveCard(card, ZoneName.Deck);
//             }
//         }
//     };
// }

// /**
//  * Cost that requires removing a card selected by the player from the game.
//  */
// export function removeFromGame(properties: SelectCostProperties): Cost {
//     return getSelectCost(GameSystems.removeFromGame(), properties, 'Select card to remove from game');
// }

// /**
//  * Cost that requires removing a card selected by the player from the game.
//  */
// export function removeSelfFromGame(properties?: { zone: Array<ZoneName> }): Cost {
//     return new GameSystemCost(GameSystems.removeFromGame(properties));
// }

// export function discardStatusToken(properties: Omit<SelectCardProperties, 'gameSystem' | 'subActionProperties'>): Cost {
//     return new MetaActionCost(
//         GameSystems.selectCard(
//             Object.assign(
//                 {
//                     gameSystem: GameSystems.discardStatusToken(),
//                     subActionProperties: (card: BaseCard) => ({ target: card.getStatusToken(CharacterStatus.Honored) })
//                 },
//                 properties
//             )
//         ),
//         'Select character to discard honored status token from'
//     );
// }

// /**
//  * Cost that will discard the status token on a card to be selected by the player
//  */
// export function discardStatusTokenFromSelf(): Cost {
//     return new GameSystemCost(GameSystems.discardStatusToken());
// }

// /**
//  * Cost that will put into play the card that initiated the ability
//  */
// export function putSelfIntoPlay(): ICost {
//     return new GameSystemCost(GameSystems.putIntoPlay());
// }

// /**
//  * Cost that will prompt for a card
//  */
// export function selectedReveal(properties: SelectCostProperties): Cost {
//     return getSelectCost(GameSystems.reveal(), properties, `Select a ${properties.cardType || 'card'} to reveal`);
// }

// /**
//  * Cost that will reveal specific cards
//  */
// export function reveal(cardFunc: (context: AbilityContext) => BaseCard[]): Cost {
//     return new GameSystemCost(GameSystems.reveal((context) => ({ target: cardFunc(context) })));
// }

// /**
//  * Cost that will pay the exact printed fate cost for the card.
//  */
// export function payPrintedFateCost(): Cost {
//     return {
//         canIgnoreForTargeting: true,
//         canPay(context: TriggeredAbilityContext) {
//             const amount = context.source.cost;
//             return (
//                 context.player.fate >= amount &&
//                 (amount === 0 || !context.player.hasRestriction('spendFate', context))
//             );
//         },
//         payEvent(context: TriggeredAbilityContext) {
//             const amount = context.source.cost;
//             return new GameEvent(
//                 EventName.OnSpendFate,
//                 { amount, context },
//                 (event) => (event.context.player.fate -= event.amount)
//             );
//         }
//     };
// }

// /**
//  * Cost that will pay the printed cost on the card minus any active
//  * adjuster effects the play has activated. Upon playing the card, all
//  * matching adjuster effects will expire, if applicable.
//  */
// export function payPlayCardResourceCost<TContext extends AbilityContext = AbilityContext>(playType: PlayType): ICost<TContext> {
//     return new PlayCardResourceCost<TContext>(playType);
// }

// /**
//  * Cost that is dependent on context.targets[targetName]
//  */
// export function payTargetDependentFateCost(targetName: string, ignoreType = false): Cost {
//     return new TargetDependentFateCost(ignoreType, targetName);
// }

// TODO: reuse variable methods for swu cards
// export function variableHonorCost(amountFunc: (context: TriggeredAbilityContext) => number): Cost {
//     return {
//         promptsPlayer: true,
//         canPay(context: TriggeredAbilityContext) {
//             return amountFunc(context) > 0 && context.game.actions.loseHonor().canAffect(context.player, context);
//         },
//         resolve(context: TriggeredAbilityContext, result) {
//             const amount = amountFunc(context);
//             const max = Math.min(amount, context.player.honor);
//             const choices = Array.from(Array(max), (x, i) => String(i + 1));
//             if (result.canCancel) {
//                 choices.push('Cancel');
//             }
//             context.game.promptWithHandlerMenu(context.player, {
//                 activePromptTitle: 'Choose how much honor to pay',
//                 context: context,
//                 choices: choices,
//                 choiceHandler: (choice) => {
//                     if (choice === 'Cancel') {
//                         context.costs.variableHonorCost = 0;
//                         result.cancelled = true;
//                     } else {
//                         context.costs.variableHonorCost = parseInt(choice);
//                     }
//                 }
//             });
//         },
//         payEvent(context: TriggeredAbilityContext) {
//             const action = context.game.actions.loseHonor({ amount: context.costs.variableHonorCost });
//             return action.generateEvent(context.player, context);
//         }
//     };
// }

// export function variableFateCost(properties: {
//     activePromptTitle: string;
//     minAmount?: Derivable<number, TriggeredAbilityContext>;
//     maxAmount: Derivable<number, TriggeredAbilityContext>;
// }): Cost {
//     function deriveMinAmount(context: TriggeredAbilityContext) {
//         return properties.minAmount === undefined ? 1 : derive(properties.minAmount, context);
//     }
//     function deriveMaxAmount(context: TriggeredAbilityContext) {
//         return properties.maxAmount === undefined ? -1 : derive(properties.maxAmount, context);
//     }
//     return {
//         promptsPlayer: true,
//         canPay(context: TriggeredAbilityContext) {
//             if ((context as any).ignoreResourceCost) {
//                 return true;
//             }
//             const costModifiers = context.player.getTotalCostModifiers(PlayType.PlayFromHand, context.source);
//             return (
//                 costModifiers < 0 ||
//                 (context.player.fate >= deriveMinAmount(context) + costModifiers &&
//                     context.game.actions.loseFate().canAffect(context.player, context))
//             );
//         },
//         resolve(context: TriggeredAbilityContext, result) {
//             const costModifiers = (context as any).ignoreResourceCost
//                 ? -1000
//                 : context.player.getTotalCostModifiers(PlayType.PlayFromHand, context.source);

//             const maxAmount = deriveMaxAmount(context);
//             const min = deriveMinAmount(context);
//             let max = context.player.fate - costModifiers;
//             if (maxAmount >= 0) {
//                 max = Math.min(maxAmount, context.player.fate - costModifiers);
//             }
//             if (!context.game.actions.loseFate().canAffect(context.player, context)) {
//                 max = Math.min(max, -costModifiers);
//             }
//             const choices = Array.from({ length: max + 1 - min }, (_, idx) => String(idx + min));
//             if (result.canCancel) {
//                 choices.push('Cancel');
//             }
//             context.game.promptWithHandlerMenu(context.player, {
//                 activePromptTitle: properties.activePromptTitle
//                     ? properties.activePromptTitle
//                     : 'Choose how much fate to pay',
//                 context: context,
//                 choices: choices,
//                 choiceHandler: (choice: string) => {
//                     if (choice === 'Cancel') {
//                         context.costs.variableFateCost = 0;
//                         result.cancelled = true;
//                     } else {
//                         context.costs.variableFateCost = Math.max(0, parseInt(choice));
//                     }
//                 }
//             });
//         },
//         payEvent(context: TriggeredAbilityContext) {
//             const payZeroFate = new HandlerAction({});
//             if ((context as any).ignoreResourceCost) {
//                 return payZeroFate.generateEvent(context.player, context);
//             }

//             const costModifiers = context.player.getTotalCostModifiers(PlayType.PlayFromHand, context.source);
//             const cost = context.costs.variableFateCost + Math.min(0, costModifiers); //+ve cost modifiers are applied by the engine
//             if (cost > 0) {
//                 const action = context.game.actions.loseFate({ amount: cost });
//                 return action.generateEvent(context.player, context);
//             }

//             return payZeroFate.generateEvent(context.player, context);
//         }
//     };
// }

// export function discardCardsExactlyVariableX(amountDerivable: Derivable<number, TriggeredAbilityContext>): Cost {
//     return {
//         promptsPlayer: true,
//         canPay(context: TriggeredAbilityContext) {
//             return (
//                 derive(amountDerivable, context) > 0 &&
//                 context.game.actions.chosenDiscard().canAffect(context.player, context)
//             );
//         },
//         resolve(context: TriggeredAbilityContext, result) {
//             const amount = derive(amountDerivable, context);
//             context.game.promptForSelect(context.player, {
//                 activePromptTitle: 'Choose ' + amount + ' card' + (amount === 1 ? '' : 's') + ' to discard',
//                 context: context,
//                 mode: TargetMode.Exactly,
//                 numCards: amount,
//                 ordered: false,
//                 zone: ZoneName.Hand,
//                 controller: RelativePlayer.Self,
//                 onSelect: (player, cards) => {
//                     if (cards.length === 0) {
//                         context.costs.discardCardsExactlyVariableX = [];
//                         result.cancelled = true;
//                     } else {
//                         context.costs.discardCardsExactlyVariableX = cards;
//                     }
//                     return true;
//                 },
//                 onCancel: () => {
//                     result.cancelled = true;
//                     return true;
//                 }
//             });
//         },
//         payEvent(context: TriggeredAbilityContext) {
//             const action = context.game.actions.discardCard({ target: context.costs.discardCardsExactlyVariableX });
//             return action.generateEvent(context.costs.discardCardsExactlyVariableX, context);
//         }
//     };
// }

// export function discardHand(): Cost {
//     return {
//         promptsPlayer: true,
//         canPay(context: TriggeredAbilityContext) {
//             return context.game.actions.chosenDiscard().canAffect(context.player, context);
//         },
//         resolve(context: TriggeredAbilityContext, result) {
//             context.costs.discardHand = context.player.hand.value();
//         },
//         payEvent(context: TriggeredAbilityContext) {
//             const action = context.game.actions.discardCard({ target: context.costs.discardHand });
//             return action.generateEvent(context.costs.discardHand, context);
//         }
//     };
// }

// export function optional(cost: ICost): ICost {
//     const getActionName = (context: TriggeredAbilityContext) =>
//         `optional${cost.getActionName(context).replace(/^./, (c) => c.toUpperCase())}`;

//     return {
//         promptsPlayer: true,
//         canPay: () => true,
//         getCostMessage: (context: TriggeredAbilityContext) =>
//             (context.costs[getActionName(context)] ? cost.getCostMessage(context) : undefined),
//         getActionName: getActionName,
//         resolve: (context: TriggeredAbilityContext, result) => {
//             if (!cost.canPay(context)) {
//                 return;
//             }
//             const actionName = getActionName(context);

//             const choices = ['Yes', 'No'];
//             const handlers = [
//                 () => {
//                     context.costs[actionName] = true;
//                 },
//                 // eslint-disable-next-line @typescript-eslint/no-empty-function
//                 () => {}
//             ];

//             if (result.canCancel) {
//                 choices.push('Cancel');
//                 handlers.push(() => {
//                     result.cancelled = true;
//                 });
//             }

//             context.game.promptWithHandlerMenu(context.player, {
//                 activePromptTitle: 'Pay optional cost?',
//                 source: context.source,
//                 choices: choices,
//                 handlers: handlers
//             });
//         },

//         payEvent: (context: TriggeredAbilityContext) => {
//             const actionName = getActionName(context);
//             if (!context.costs[actionName]) {
//                 const doNothing = new ExecuteHandlerSystem({});
//                 return doNothing.generateEvent(context.player, context);
//             }

//             return cost.queueGenerateEventGameSteps(context, {});
//         }
//     };
// }

// export function optionalFateCost(amount: number): Cost {
//     return {
//         promptsPlayer: true,
//         canPay() {
//             return true;
//         },
//         getActionName(context: TriggeredAbilityContext) {
//             return 'optionalFateCost';
//         },
//         getCostMessage: (context: TriggeredAbilityContext) => {
//             if (context.costs.optionalFateCost === 0) {
//                 return undefined;
//             }
//             return ['paying {1} fate', [amount]];
//         },
//         resolve(context: TriggeredAbilityContext, result) {
//             let fateAvailable = true;
//             if (context.player.fate < amount) {
//                 fateAvailable = false;
//             }
//             if (context.player.hasRestriction('spendFate', context)) {
//                 fateAvailable = false;
//             }
//             let choices = [];
//             let handlers = [];
//             context.costs.optionalFateCost = 0;

//             if (fateAvailable) {
//                 choices = ['Yes', 'No'];
//                 handlers = [
//                     () => (context.costs.optionalFateCost = amount),
//                     () => (context.costs.optionalFateCost = 0)
//                 ];
//             }
//             if (fateAvailable && result.canCancel) {
//                 choices.push('Cancel');
//                 handlers.push(() => {
//                     result.cancelled = true;
//                 });
//             }

//             if (choices.length > 0) {
//                 context.game.promptWithHandlerMenu(context.player, {
//                     activePromptTitle: 'Spend ' + amount + ' fate?',
//                     source: context.source,
//                     choices: choices,
//                     handlers: handlers
//                 });
//             }
//         },
//         pay(context: TriggeredAbilityContext) {
//             context.player.fate -= context.costs.optionalFateCost;
//         }
//     };
// }

// export function nameCard(): ICost {
//     return {
//         selectCardName(player, cardName, context) {
//             context.costs.nameCardCost = cardName;
//             return true;
//         },
//         getActionName(context: TriggeredAbilityContext) {
//             return 'nameCard';
//         },
//         getCostMessage(context: TriggeredAbilityContext) {
//             return ['naming {1}', [context.costs.nameCardCost]];
//         },
//         canPay() {
//             return true;
//         },
//         resolve(context: TriggeredAbilityContext) {
//             const dummyObject = {
//                 selectCardName: (player, cardName, context) => {
//                     context.costs.nameCardCost = cardName;
//                     return true;
//                 }
//             };

//             context.game.promptWithMenu(context.player, dummyObject, {
//                 context: context,
//                 activePrompt: {
//                     menuTitle: 'Name a card',
//                     controls: [
//                         { type: 'card-name', command: 'menuButton', method: 'selectCardName', name: 'card-name' }
//                     ]
//                 }
//             });
//         },
//         // eslint-disable-next-line @typescript-eslint/no-empty-function
//         pay() {}
//     };
// }

// export function switchZone(): Cost {
//     return {
//         promptsPlayer: false,
//         canPay(context: TriggeredAbilityContext) {
//             const canMoveHome = context.game.actions.sendHome().canAffect(context.source, context);
//             const canMoveToConflict = context.game.actions.moveToConflict().canAffect(context.source, context);

//             return canMoveHome || canMoveToConflict;
//         },
//         getActionName(context: TriggeredAbilityContext) {
//             return 'switchZone';
//         },
//         getCostMessage(context: TriggeredAbilityContext) {
//             if (!context.source.isParticipating()) {
//                 return ['moving {1} home', [context.source]];
//             }
//             return ['moving {1} to the conflict', [context.source]];
//         },
//         resolve(context: TriggeredAbilityContext, result) {
//             context.costs.switchZone = context.source;
//         },
//         payEvent(context: TriggeredAbilityContext) {
//             const action = context.source.isParticipating()
//                 ? context.game.actions.sendHome({ target: context.costs.switchZone })
//                 : context.game.actions.moveToConflict({ target: context.costs.switchZone });
//             return action.generateEvent(context.costs.switchZone, context);
//         }
//     };
// }
