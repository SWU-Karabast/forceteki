import type { PlayerOrCardAbility } from './PlayerOrCardAbility';
import type { Aspect, PlayType } from '../Constants';
import { Stage } from '../Constants';
import { OngoingEffectSource } from '../ongoingEffect/OngoingEffectSource';
import type { Game } from '../Game';
import type { GameSystem } from '../gameSystem/GameSystem';
import type { Player } from '../Player';
import type { Card } from '../card/Card';
import type { TriggeredAbilityContext } from './TriggeredAbilityContext';
import type { IOngoingEffectProps } from '../../Interfaces';
import type { ReplacementEffectContext } from './ReplacementEffectContext';
import type { AbilityLimit } from './AbilityLimit';

/**
 * The Pass option of an optional ability whose immediate effect shows Pass in its own prompt (see
 * {@link GameSystem.canShowAbilityPassOption}) instead of the "You may trigger this ability" prompt.
 */
export interface IAbilityPassOption {
    buttonText: string;
    player: Player;

    /** Set once a prompt has shown the option, so that it is offered only once per resolution. */
    shown: boolean;
}

export interface IAbilityContextProperties {
    game: Game;
    source?: any;
    player?: Player;
    ability?: PlayerOrCardAbility;
    limit?: AbilityLimit;
    ongoingEffect?: IOngoingEffectProps<any>;
    costs?: any;
    costAspects?: Aspect[];
    targets?: any;
    selects?: any;
    tokens?: any;
    events?: any[];
    stage?: Stage;
    targetAbility?: any;
    playType?: PlayType;

    selectedPromptCards?: Card[];
}

/**
 * Data class that wraps relevant game state for the execution of a PlayerOrCardAbility.
 * While the structure will vary from inheriting classes, it is guaranteed to have at least the `game` object, the
 * `player` that is executing the action, and the `source` card object that the ability is generated from.
 */
export class AbilityContext<TSource extends Card = Card> {
    public game: Game;
    // LKI migration, temporary: card code gets the ability's card as the live Card: the channels card code compares
    // with each other convert together, at one flip (D-40).
    // The flip makes it a reference to the copy the context is about (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get source(): ICardReference`, written as `exposeCard(properties.source)` in the constructor.
    public source: TSource;
    public player: Player;
    public ability?: PlayerOrCardAbility;
    public ongoingEffect?: IOngoingEffectProps<any>;
    // LKI migration, temporary: a paid card is the live Card: contexts hold cards until D-40's flip.
    // The flip makes it a reference, bound at payment and following this ability's own moves (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get costs(): any` (open question 9), a paid card in it written as `exposeCard(target)`.
    public costs: any;
    public costAspects: Aspect[];
    // LKI migration, temporary: a chosen card is the live Card: contexts hold cards until D-40's flip.
    // The flip makes it a reference to the copy chosen, following this ability's own moves (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get targets(): any` (open question 9), a chosen card in it written as `exposeCard(target)` in `setTargetResult`.
    public targets: any;
    public selects: any;
    public events: any[];
    public stage: Stage;
    public targetAbility: any;
    // LKI migration, temporary: a chosen card is the live Card: contexts hold cards until D-40's flip.
    // The flip makes it a reference to the copy chosen, following this ability's own moves (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get target(): any` (open question 9), a chosen card written as `exposeCard(target)` in `setTargetResult`.
    public target: any;
    public select: string;
    public subResolution = false;
    public choosingPlayerOverride: Player = null;
    public gameActionsResolutionChain: GameSystem[] = [];
    public playType?: PlayType;
    public cardStateWhenInitiated: any = null;

    // LKI migration, temporary: the cards chosen in a search or view prompt are live Cards: contexts hold cards
    // until D-40's flip.
    // The flip makes them references, bound at selection and following this ability's own moves (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get selectedPromptCards(): ICardReference[]`, written as `exposeCard(selectedCards)` at selection.
    public selectedPromptCards: Card[] = [];
    public activeAttackId?: number;

    /**
     * Pending increase to the damage dealt by the ability being resolved in this context.
     * Set by replacement effects that apply when the ability is initiated (e.g. Ty Yorrick, Monster Hunter)
     * and consumed by damage-generating systems when their damage events are created.
     */
    public pendingAbilityDamageIncrease = 0;

    /** Set when this optional ability's Pass option is shown by its immediate effect's prompt; see {@link IAbilityPassOption}. */
    public abilityPassOption?: IAbilityPassOption;

    // Capture the limit for this resolution. A card leaving and returning can
    // replace its live limit while existing contexts still share the old one.
    private readonly limit?: AbilityLimit;

    public constructor(properties: IAbilityContextProperties) {
        this.game = properties.game;
        this.source = properties.source || new OngoingEffectSource(this.game);
        this.player = properties.player;
        this.ability = properties.ability;
        this.limit = 'limit' in properties
            ? properties.limit
            : this.ability?.captureLimit?.();
        this.costs = properties.costs || {};
        this.costAspects = properties.costAspects || [];
        this.ongoingEffect = properties.ongoingEffect;
        this.targets = properties.targets || {};
        this.selects = properties.selects || {};
        this.stage = properties.stage || Stage.Effect;
        this.targetAbility = properties.targetAbility;
        this.selectedPromptCards = properties.selectedPromptCards || [];
        this.events = properties.events || [];
        // const zone = this.player && this.player.playableZones.find(zone => zone.contains(this.source));

        this.playType = this.ability?.isPlayCardAbility()
            ? properties.playType ?? (this.player && this.player.findPlayType(this.source))
            : null;
    }

    /** Returns the events or their replacement effect events that are resolved. */
    // LKI migration, temporary: the events' card fields, generatedTokens among them, hold live Cards: events carry
    // cards until D-40's flip.
    // D-40 types the events for card code, then the flip makes those fields references (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get resolvedEvents(): ICardFacingEvent[]`.
    public get resolvedEvents(): any[] {
        return this.events.flatMap((event) => event.resolvedEvents);
    }

    public isTriggered(): this is TriggeredAbilityContext<TSource> {
        return false;
    }

    public isReplacement(): this is ReplacementEffectContext<TSource> {
        return false;
    }

    public isAtLimit(): boolean {
        return this.limit?.isAtMax(this.player) ?? false;
    }

    public incrementLimit(): void {
        this.limit?.increment(this.player);
    }

    public copy(newProps: Partial<IAbilityContextProperties> = {}): AbilityContext<TSource> {
        const copy = this.createCopy(newProps);
        copy.target = this.target;
        copy.costAspects = this.costAspects;
        copy.select = this.select;
        copy.subResolution = this.subResolution;
        copy.choosingPlayerOverride = this.choosingPlayerOverride;
        copy.gameActionsResolutionChain = this.gameActionsResolutionChain;
        copy.playType = this.playType;
        copy.events = this.events;
        copy.activeAttackId = this.activeAttackId;
        copy.abilityPassOption = this.abilityPassOption;
        return copy;
    }

    public createCopy(newProps: Partial<IAbilityContextProperties>) {
        return new AbilityContext<TSource>(Object.assign(this.getProps(), newProps));
    }

    public getProps(): IAbilityContextProperties {
        return {
            game: this.game,
            source: this.source,
            player: this.player,
            ability: this.ability,
            limit: this.limit,
            ongoingEffect: this.ongoingEffect,
            costs: Object.assign({}, this.costs),
            costAspects: this.costAspects,
            targets: Object.assign({}, this.targets),
            selects: Object.assign({}, this.selects),
            events: this.events,
            stage: this.stage,
            targetAbility: this.targetAbility,
            playType: this.playType,
            selectedPromptCards: this.selectedPromptCards,
        };
    }
}
