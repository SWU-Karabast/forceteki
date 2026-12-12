import type { ISetId } from '../../Interfaces';
import type { AbilityContext } from '../ability/AbilityContext';
import type { Card } from '../card/Card';
import type { TokenUpgradeName } from '../Constants';
import type { BaseCardSelector } from '../cardSelector/BaseCardSelector';
import type { GameSystem } from '../gameSystem/GameSystem';
import type { OngoingEffectSourceBase } from '../ongoingEffect/OngoingEffectSource';
import type { Player } from '../Player';

export enum DisplayCardSelectionState {
    Selectable = 'selectable',
    Selected = 'selected',
    Unselectable = 'unselectable',
    Invalid = 'invalid',
    ViewOnly = 'viewOnly'
}

export enum PromptType {
    Initiative = 'initiative',
    Number = 'number',
    Resource = 'resource',
    ActionWindow = 'actionWindow',
    DisplayCards = 'displayCards',
    DistributeAmongTargets = 'distributeAmongTargets',
    TriggerWindow = 'triggerWindow',
    PassDelay = 'passDelay',
    BatchTriggerResolution = 'batchTriggerResolution',
    OptionalTrigger = 'optionalTrigger',
    ActionSelection = 'actionSelection',
    ModalEffectSelection = 'modalEffectSelection',
}

/**
 * In the regroup phase's resource step, what the player with the initiative has chosen, as their opponent is shown it.
 * The opponent learns only whether a card was resourced, never which one.
 */
export enum OpponentResourceChoice {
    NotChosen = 'notChosen',
    Resourced = 'resourced',
    Passed = 'passed',
}

/** In the setup phase's mulligan, what the player with the initiative has chosen, as their opponent is shown it. */
export enum OpponentMulliganChoice {
    NotChosen = 'notChosen',
    Mulligan = 'mulligan',
    Keep = 'keep',
}

export interface IButton {
    text: string;
    arg: string;
    command?: string;
    disabled?: boolean;
}

export interface ITriggerWindowSourceCard {
    id: string;
    uuid: string;
    name: string;
    setId?: Partial<ISetId>;
    type: string;
    printedType?: string;
}

/**
 * A menu button that renders a source card, with an optional display label shown in place of `text`.
 * Richer than a plain text button but not tied to the trigger-resolution window (which layers on
 * `hasLegalEffects`/`count` via ITriggerWindowButton).
 */
export interface IButtonWithSourceCard extends IButton {
    sourceCard?: ITriggerWindowSourceCard;

    /** Display label rendered in place of `text` by richer prompt UIs (e.g. the ability name on an optional-trigger card button). Never used for command matching. */
    label?: string;
}

export interface ITriggerWindowButton extends IButtonWithSourceCard {
    hasLegalEffects: boolean;

    /** Number of similar triggers this button represents (> 1 when several were grouped into one choice) */
    count?: number;

    /** Whether or not this trigger button represents an optional ability that can be passed by the player */
    optional?: boolean;

    /** Command arg the client sends to decline an optional trigger; only set when {@link optional} is true. */
    passArg?: string;

    /** Label for the inline decline button (respects an ability's custom pass text); only set when {@link optional} is true. */
    passText?: string;
}

/** A card button for one of a clicked card's available actions in the action-selection prompt. */
export interface IActionSelectionButton extends IButtonWithSourceCard {
    hasLegalEffects: boolean;

    /** True when the action was gained from another card, which is the {@link sourceCard} shown in place of the clicked card. */
    gained: boolean;
}

/**
 * Why a modal ability's option can't be chosen. Each value is the text the client shows verbatim as the option's
 * badge, so keep the values human-readable: the wording can then change without a client release.
 */
export enum ModalEffectUnavailableReason {
    AlreadyChosen = 'Already chosen',
}

/** A card button for one of a modal ability's options in the modal-effect selection prompt. */
export interface IModalEffectSelectionButton extends IButtonWithSourceCard {
    hasLegalEffects: boolean;

    /**
     * Present (with `disabled: true`) when the option can't be chosen right now, e.g. because it was already chosen.
     * The client shows it as the button's badge.
     */
    unavailableReason?: ModalEffectUnavailableReason;
}

/**
 * A single selectable entry in the "choose which trigger to resolve first" prompt. Usually one per
 * triggered ability, but a window may collapse several similar triggers into one choice (e.g. all of a
 * unit's Advantage tokens, or a heal that fires once per defeated unit). Accessors are lazy so they're
 * only evaluated when a prompt is actually shown — computing a title eagerly can have side effects and
 * crash for sources that have already left play.
 */
export interface IResolutionChoice {
    getTitle: () => string;
    getSourceCard: () => ITriggerWindowSourceCard | undefined;
    hasLegalEffects: () => boolean;
    handler: () => void;

    /** Number of grouped triggers this choice represents; omitted or 1 for an ungrouped single trigger */
    count?: number;

    /**
     * Present only when this choice is an optional ("may") trigger whose owner is the currently resolving
     * player, so the Trigger/Pass decision can be made inline in the resolution-order prompt instead of via
     * a follow-up interstitial. `onTrigger` resolves the ability without re-prompting to opt in; `onPass`
     * declines it (running any "if you do not" clause). When absent, {@link handler} is used, which preserves
     * the interstitial for the single-trigger fast path and for non-inline optionals.
     */
    optional?: {
        onTrigger: () => void;
        onPass: () => void;

        /** Label for the decline button, respecting an ability's custom pass text (defaults to "Pass"). */
        passButtonText: string;
    };
}

/**
 * Payload for the batch-resolution modal shown after selecting a grouped trigger. Lets the player choose
 * to resolve just the next instance or all remaining instances of that trigger.
 */
export interface IBatchTriggerResolutionPromptData {
    sourceCard?: ITriggerWindowSourceCard;
    title: string;
    remainingCount: number;
}

export interface INumberPromptData {
    min: number;
    max: number;
}

export interface IDisplayCard {
    cardUuid: string;
    setId: ISetId;
    internalName: string;
    selectionState: DisplayCardSelectionState;
    displayText?: string;
    selectionOrder?: number;
}

export enum StatefulPromptType {
    DistributeDamage = 'distributeDamage',
    DistributeIndirectDamage = 'distributeIndirectDamage',
    DistributeHealing = 'distributeHealing',
    DistributeTokenUpgrade = 'distributeTokenUpgrade',
}

export enum SelectCardMode {
    Single = 'single',
    Multiple = 'multiple',
}

export type DistributePromptType =
  | StatefulPromptType.DistributeDamage
  | StatefulPromptType.DistributeIndirectDamage
  | StatefulPromptType.DistributeTokenUpgrade
  | StatefulPromptType.DistributeHealing;

export type IStatefulPromptResults = IDistributeAmongTargetsPromptResults;

export interface IPromptPropertiesBase {
    activePromptTitle?: ((context: AbilityContext) => string) | string;
    waitingPromptTitle?: string;
    promptTitle?: string;
}

export interface IDistributeAmongTargetsPromptProperties extends IPromptPropertiesBase {
    type: DistributePromptType;
    amount: number;
    source: Card;
    canChooseNoTargets: boolean;
    canDistributeLess: boolean;
    maxTargets?: number;
    legalTargets: Card[];
    resultsHandler: (results: IDistributeAmongTargetsPromptMapResults) => void;

    /**
     * Set when the distribution comes from an ability `source` gained from another card (e.g. Vernestra Rwoh copying
     * a unit's "When Played" ability), so the prompt can name which card's ability is being resolved.
     */
    gainAbilitySource?: Card;

    /** Which token upgrade is being distributed. Only set when `type` is {@link StatefulPromptType.DistributeTokenUpgrade}. */
    tokenType?: TokenUpgradeName;
}

export interface IDistributeAmongTargetsPromptData {
    type: DistributePromptType;
    amount: number;
    isIndirectDamage: boolean;
    canDistributeLess: boolean;
    canChooseNoTargets: boolean;
    maxTargets?: number;

    /** Which token upgrade is being distributed. Only set when `type` is {@link StatefulPromptType.DistributeTokenUpgrade}. */
    tokenType?: TokenUpgradeName;
}

export interface IDistributeAmongTargetsPromptResults {
    type: DistributePromptType;
    valueDistribution: {
        uuid: string;
        amount: number;
    }[];
}

export interface IDistributeAmongTargetsPromptMapResults {
    type: DistributePromptType;
    valueDistribution: Map<Card, number>;
}

export interface ISelectCardPromptProperties extends IPromptPropertiesBase {
    source: string | OngoingEffectSourceBase;
    isOpponentEffect: boolean;

    activePromptTitle?: ((context: AbilityContext, selectedCards?: Card[]) => string) | string;
    attackTargetingHighlightAttacker?: Card;
    availableCards?: Card[];
    buttons?: IButton[];
    cardCondition?: (card: Card, context?: AbilityContext) => boolean;
    context?: AbilityContext;
    hideIfNoLegalTargets?: boolean;
    immediateEffect?: GameSystem;
    mustSelect?: Card[];
    onCancel?: (player: Player) => void;
    onMenuCommand?: (arg: string) => boolean;
    onSelect?: (card: Card | Card[]) => boolean;
    onSelectionSetChanged?: (selectedCards: Card[], context: AbilityContext) => void;
    selectCardMode: SelectCardMode;
    selectOrder?: boolean;
    selector: BaseCardSelector<AbilityContext>;
}

export interface IDisplayCardPromptPropertiesBase extends IPromptPropertiesBase {
    displayCards: Card[];
    source: string | OngoingEffectSourceBase;
}

export interface IDisplayCardsBasicPromptProperties extends IDisplayCardPromptPropertiesBase {
    displayTextByCardUuid?: Map<string, string>;
}

export interface IDisplayCardsWithButtonsPromptProperties extends IDisplayCardPromptPropertiesBase {
    onCardButton: (card: Card, arg: string) => void;
    perCardButtons: IButton[];
    onComplete?: () => void;
}

export interface ISelectableCard {
    card: Card;
    selectionState: DisplayCardSelectionState;
}

export interface IDisplayCardsSelectProperties extends IDisplayCardPromptPropertiesBase {
    selectedCardsHandler: (cards: Card[]) => void;
    validCardCondition?: (card: Card) => boolean;
    canChooseFewer?: boolean;
    maxCards?: number;
    multiSelectCondition?: (card: Card, currentlySelectedCards: Card[]) => boolean;
    noSelectedCardsButtonText?: string;
    selectedCardsButtonText?: string;
    showSelectionOrder?: boolean;
    displayTextByCardUuid?: Map<string, string>;

    /**
     * If true, the player confirms their choice with the done button even when `maxCards` is 1. Otherwise choosing
     * the only card that can be chosen completes the prompt at once.
     */
    alwaysConfirmSelection?: boolean;

    /** If set, adds a button with this text that chooses every card that can be chosen (up to `maxCards`) and completes the prompt */
    selectAllButtonText?: string;

    /**
     * If set (with `canChooseFewer`), adds a button with this text that completes the prompt with no cards, whatever
     * has been chosen. The done button then keeps its text and its place, and is disabled until a card is chosen, so
     * no button changes or moves as the player chooses. Used in place of `noSelectedCardsButtonText`.
     */
    selectNoneButtonText?: string;
}
