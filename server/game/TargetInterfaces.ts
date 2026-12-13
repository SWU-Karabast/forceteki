import type { AbilityContext } from './core/ability/AbilityContext';
import type { TriggeredAbilityContext } from './core/ability/TriggeredAbilityContext';
import type { GameSystem } from './core/gameSystem/GameSystem';
import type { Card } from './core/card/Card';
import type { CardTypeFilter, GameStateChangeRequired, NamedAction, RelativePlayer, RelativePlayerFilter, TargetMode, WildcardCardType, WildcardZoneName, ZoneFilter } from './core/Constants';
import type { PlayerTargetSystem } from './core/gameSystem/PlayerTargetSystem';
import type { AggregateSystem } from './core/gameSystem/AggregateSystem';

// allow block comments without spaces so we can have compact jsdoc descriptions in this file
/* eslint @stylistic/lines-around-comment: off */

// ********************************************** EXPORTED TYPES **********************************************

/** A selector's card type filter as written: one filter, or several. */
export type CardTypeFilterValue = CardTypeFilter | CardTypeFilter[];

/** A selector's zone filter as written: one filter, or several. */
export type ZoneFilterValue = ZoneFilter | ZoneFilter[];

/** The card type filter a selector has when none is written: any card. */
export type DefaultCardTypeFilter = WildcardCardType.Any;

/** The zone filter a selector has when none is written: every zone a card can be attacked in. */
export type DefaultZoneFilter = WildcardZoneName.AnyAttackable;

/**
 * What a selector's callbacks receive for each candidate, given the card type and zone filters the selector
 * was written with. The calls that take a selector (the registrar's, `selectCard`, the select costs) infer
 * both from the props, and a filter left out is the selector's default: any card type, in any attackable zone.
 *
 * For now every candidate is the card itself. LKI's switch to views (D-38) maps each pair of filters to the
 * narrowest current view they make sound, such as a unit in an arena to the in-play unit view, so a callback
 * reads a unit's power without an in-play guard only where the filters guarantee one.
 */
// LKI migration, temporary: the filters go unused until the switch to views maps them to a view (D-38), which
// removes this exemption; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
// Final form, roughly: `export type Candidate<TType …, TZone …> = [Element<TType>] extends [UnitTypes] ? ([Element<TZone>] extends [InPlayZones] ? ICurrentUnitInPlayProperties : ICurrentUnitProperties) : … : [Element<TZone>] extends [InPlayZones] ? ICurrentInPlayCardProperties : ICurrentCardProperties;`, upgrades alike (`VIEW_CANDIDATE` in scripts/lki-codemod/switch.ts), with no `eslint-disable`.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type Candidate<TType extends CardTypeFilterValue = CardTypeFilterValue, TZone extends ZoneFilterValue = ZoneFilterValue> = Card;

export type ICardTargetResolver<
    TContext extends AbilityContext,
    TType extends CardTypeFilterValue = CardTypeFilterValue,
    TZone extends ZoneFilterValue = ZoneFilterValue
> =
  | ICardExactlyUpToTargetResolver<TContext, TType, TZone>
  | ICardExactlyUpToVariableTargetResolver<TContext, TType, TZone>
  | ICardBetweenVariableTargetResolver<TContext, TType, TZone>
  | ICardMaxStatTargetResolver<TContext, TType, TZone>
  | ICardSingleUnlimitedTargetResolver<TContext, TType, TZone>;

export type IActionTargetResolver<
    TContext extends AbilityContext = AbilityContext,
    TType extends CardTypeFilterValue = CardTypeFilterValue,
    TZone extends ZoneFilterValue = ZoneFilterValue
> =
  | ICardTargetResolver<TContext, TType, TZone>
  | ISelectTargetResolver<TContext>
  | ISelectUnlessTargetResolver<TContext>
  | INumberTargetResolver<TContext>
  | IDropdownListTargetResolver<TContext>
  | IPlayerTargetResolver<TContext>;

export type ITriggeredAbilityTargetResolver<
    TContext extends TriggeredAbilityContext = TriggeredAbilityContext,
    TType extends CardTypeFilterValue = CardTypeFilterValue,
    TZone extends ZoneFilterValue = ZoneFilterValue
> =
  | ICardTargetResolver<TContext, TType, TZone>
  | ISelectTargetResolver<TContext>
  | ISelectUnlessTargetResolver<TContext>
  | INumberTargetResolver<TContext>
  | IDropdownListTargetResolver<TContext>
  | IPlayerTargetResolver<TContext>;

export type ICardTargetsResolver<TContext extends AbilityContext> = ICardTargetResolver<TContext> & { optional?: boolean };

export type IActionTargetsResolverInner<TContext extends AbilityContext = AbilityContext> =
  | ICardTargetsResolver<TContext>
  | ISelectTargetResolver<TContext>
  | ISelectUnlessTargetResolver<TContext>
  | INumberTargetResolver<TContext>
  | IDropdownListTargetResolver<TContext>
  | IPlayerTargetResolver<TContext>;

export type ITriggeredAbilityTargetsResolverInner<TContext extends TriggeredAbilityContext = TriggeredAbilityContext> =
  | ICardTargetsResolver<TContext>
  | ISelectTargetResolver<TContext>
  | ISelectUnlessTargetResolver<TContext>
  | INumberTargetResolver<TContext>
  | IDropdownListTargetResolver<TContext>
  | IPlayerTargetResolver<TContext>;

export type IActionTargetsResolver<TContext extends AbilityContext = AbilityContext> = Record<string, IActionTargetsResolverInner<TContext>>;

export type ITriggeredAbilityTargetsResolver<TContext extends TriggeredAbilityContext = TriggeredAbilityContext> = Record<string, ITriggeredAbilityTargetsResolverInner<TContext>>;

export interface ISelectTargetResolver<TContext extends AbilityContext> extends ISelectTargetResolverBase<TContext> {
    mode: TargetMode.Select;
    choices: IChoicesInterface | ((context: TContext) => IChoicesInterface);
}

export interface ISelectUnlessTargetResolver<TContext extends AbilityContext> extends ISelectTargetResolverBase<TContext> {
    mode: TargetMode.SelectUnless;
    /** The effect the choosing player can pay to avoid the default effect (SelectUnless mode only) */
    unlessEffect: ISelectUnlessEffect<TContext>;
    /** The effect to resolve if the choosing player declines or cannot pay the unless effect (SelectUnless mode only) */
    defaultEffect: ISelectUnlessEffect<TContext>;
}

export interface INumberTargetResolver<TContext extends AbilityContext> extends ITargetResolverBase<TContext> {
    mode: TargetMode.ChooseNumber;
    min: number | ((context: TContext) => number);
    max: number | ((context: TContext) => number);
    condition?: (context: AbilityContext) => boolean;
    logSelection?: boolean;
}

export interface IDropdownListTargetResolver<TContext extends AbilityContext> extends ITargetResolverBase<TContext> {
    mode: TargetMode.DropdownList;
    options: string[] | ((context: TContext) => string[]);
    condition?: (context: AbilityContext) => boolean;
    logSelection?: boolean;
}

export interface ITargetResolverBase<TContext extends AbilityContext> {
    activePromptTitle?: ((context: TContext) => string) | string;
    waitingPromptTitle?: string;
    appendToDefaultTitle?: string;

    // TODO: allow this be a concrete player object as well as a RelativePlayer enum
    /** Selects which player is choosing the target (defaults to the player controlling the source card) */
    choosingPlayer?: ((context: TContext) => RelativePlayer) | RelativePlayer;
    hideIfNoLegalTargets?: boolean;
    immediateEffect?: GameSystem<TContext>;
    dependsOn?: string;
    mustChangeGameState?: GameStateChangeRequired;
}

// TODO: add functionality to PlayerTargetResolver to autodetect any invalid target players.
export interface IPlayerTargetResolver<TContext extends AbilityContext> extends ITargetResolverBase<TContext> {
    mode: TargetMode.Player | TargetMode.MultiplePlayers;
    effectChoices?: (relativePlayer: RelativePlayer, context: TContext) => string;
    immediateEffect?: PlayerTargetSystem<TContext> | AggregateSystem<TContext>;
}

export type IChoicesInterface<TContext extends AbilityContext = AbilityContext> = Record<string, GameSystem<TContext>>;

/** Represents an effect paired with its prompt button for SelectUnless mode */
export interface ISelectUnlessEffect<TContext extends AbilityContext> {
    effect: GameSystem<TContext> | ((context: TContext) => GameSystem<TContext>);
    promptButtonText: NamedAction;
}

// ********************************************** INTERNAL TYPES **********************************************
interface ICardTargetResolverBase<TContext extends AbilityContext, TType extends CardTypeFilterValue, TZone extends ZoneFilterValue>
    extends ITargetResolverBase<TContext> {
    // LKI migration, temporary: its selectedCards parameter is typed Card[]: the switch (D-38) converts only the selector
    // callbacks' selections, multiSelectCardCondition's among them.
    // D-40's present switch types it as current views (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `activePromptTitle?: ((context: TContext, selectedCards?: Candidate<TType, TZone>[]) => string) | string;`.
    activePromptTitle?: ((context: TContext, selectedCards?: Card[]) => string) | string;
    cardTypeFilter?: TType;
    zoneFilter?: TZone;

    /**
     * Leaves out the ability's own card, `context.source`, as "another unit" asks; for an ability a card gains,
     * the card that gained it. Checked before {@link cardCondition}.
     */
    excludeSelf?: boolean;
    cardCondition?: (card: Candidate<TType, TZone>, context?: TContext) => boolean;

    /** If zoneFilter includes ZoneName.Capture, use this to filter down to only the capture zones of specific units. Otherwise, all captured units in the arena will be targeted. */
    capturedByFilter?: Card | Card[] | ((context: TContext) => (Card | Card[]));

    /** Filter cards by their controller */
    controller?: ((context: TContext) => RelativePlayerFilter) | RelativePlayerFilter;

    // LKI migration, temporary: its selectedCards parameter is typed Card[]: the switch (D-38) converts only the selector
    // callbacks' selections, multiSelectCardCondition's among them.
    // D-40's present switch types it as current views (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `onSelectionSetChanged?: (selectedCards: Candidate<TType, TZone>[], context: TContext) => void;`.
    onSelectionSetChanged?: (selectedCards: Card[], context: TContext) => void;
}

interface ICardExactlyUpToTargetResolver<TContext extends AbilityContext, TType extends CardTypeFilterValue, TZone extends ZoneFilterValue>
    extends ICardTargetResolverBase<TContext, TType, TZone> {
    mode: TargetMode.Exactly | TargetMode.UpTo;
    canChooseNoCards?: boolean;
    numCards: number;
    multiSelectCardCondition?: (card: Candidate<TType, TZone>, selectedCards: Card[], context?: TContext) => boolean;
}

interface ICardExactlyUpToVariableTargetResolver<TContext extends AbilityContext, TType extends CardTypeFilterValue, TZone extends ZoneFilterValue>
    extends ICardTargetResolverBase<TContext, TType, TZone> {
    mode: TargetMode.ExactlyVariable | TargetMode.UpToVariable;
    // LKI migration, temporary: its selectedCards parameter is typed Card[]: the switch (D-38) converts only the selector
    // callbacks' selections, multiSelectCardCondition's among them.
    // D-40's present switch types it as current views (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `numCardsFunc: (context: TContext, selectedCards?: Candidate<TType, TZone>[]) => number;`.
    numCardsFunc: (context: TContext, selectedCards?: Card[]) => number;
    canChooseNoCards?: boolean;
    multiSelectCardCondition?: (card: Candidate<TType, TZone>, selectedCards: Card[], context?: TContext) => boolean;
}

interface ICardBetweenVariableTargetResolver<TContext extends AbilityContext, TType extends CardTypeFilterValue, TZone extends ZoneFilterValue>
    extends ICardTargetResolverBase<TContext, TType, TZone> {
    mode: TargetMode.BetweenVariable;
    // LKI migration, temporary: their selectedCards parameters are typed Card[]: the switch (D-38) converts only the
    // selector callbacks' selections, multiSelectCardCondition's among them.
    // D-40's present switch types them as current views (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `minNumCardsFunc?: (context: TContext, selectedCards?: Candidate<TType, TZone>[]) => number;` and `maxNumCardsFunc?: (context: TContext, selectedCards?: Candidate<TType, TZone>[]) => number;`.
    minNumCardsFunc?: (context: TContext, selectedCards?: Card[]) => number;
    maxNumCardsFunc?: (context: TContext, selectedCards?: Card[]) => number;
    // LKI migration, temporary: its card and selectedCards parameters are typed Card: it is not a selector callback, so the
    // switch (D-38) does not reach it.
    // D-40's present switch types them as current views (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `useSingleSelectModeFunc?: (cardCurrent: ICurrentCardProperties, selectedCards: Candidate<TType, TZone>[], context?: TContext) => boolean;`.
    useSingleSelectModeFunc?: (card: Card, selectedCards: Card[], context?: TContext) => boolean;
    multiSelectCardCondition?: (card: Candidate<TType, TZone>, selectedCards: Card[], context?: TContext) => boolean;
}

interface ICardMaxStatTargetResolver<TContext extends AbilityContext, TType extends CardTypeFilterValue, TZone extends ZoneFilterValue>
    extends ICardTargetResolverBase<TContext, TType, TZone> {
    mode: TargetMode.MaxStat;
    numCards: number;
    // LKI migration, temporary: its card parameter is typed Card: it is not a selector callback, so the switch (D-38)
    // does not reach it.
    // D-40's present switch types it as a current view (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `cardStat: (cardCurrent: Candidate<TType, TZone>) => number;`.
    cardStat: (card: Card) => number;
    maxStat: () => number;
    canChooseNoCards?: boolean;
}

interface ICardSingleUnlimitedTargetResolver<TContext extends AbilityContext, TType extends CardTypeFilterValue, TZone extends ZoneFilterValue>
    extends ICardTargetResolverBase<TContext, TType, TZone> {
    mode?: TargetMode.Single | TargetMode.Unlimited;
    canChooseNoCards?: boolean;
    multiSelectCardCondition?: (card: Candidate<TType, TZone>, selectedCards: Card[], context?: TContext) => boolean;
}

interface ISelectTargetResolverBase<TContext extends AbilityContext> extends ITargetResolverBase<TContext> {
    mode: TargetMode.Select | TargetMode.SelectUnless;
    condition?: (context: TContext) => boolean;
    checkTarget?: boolean;
    showUnresolvable?: boolean;
    highlightCards?: Card | Card[] | ((context: TContext) => (Card | Card[]));
}
