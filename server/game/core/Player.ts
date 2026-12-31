import type { IGameObjectState } from './GameObject';
import { GameObject } from './GameObject';
import type { Deck } from '../../utils/deck/Deck.js';
import type { IDeckListForLoading } from '../../utils/deck/DeckInterfaces';
import type { CostAdjuster } from './cost/CostAdjuster';
import { PlayableZone } from './PlayableZone';
import { PlayerPromptState } from './PlayerPromptState.js';
import { Contract } from './utils/Contract';
import type { Aspect, KeywordName, MoveZoneDestination, Trait } from './Constants';
import { CardType } from './Constants';
import {
    AlertType,
    ChatObjectType,
    EffectName,
    PhaseName,
    PlayType,
    RelativePlayer,
    SwuGameFormat,
    TokenCardName,
    WildcardCardType,
    WildcardRelativePlayer,
    ZoneName
} from './Constants';

import { EnumHelpers } from './utils/EnumHelpers';
import { Helpers } from './utils/Helpers';
import type { AbilityContext } from './ability/AbilityContext';
import { HandZone } from './zone/HandZone';
import { DeckZone } from './zone/DeckZone';
import { ResourceZone } from './zone/ResourceZone';
import { DiscardZone } from './zone/DiscardZone';
import { OutsideTheGameZone } from './zone/OutsideTheGameZone';
import { BaseZone } from './zone/BaseZone';
import type { Game } from './Game';
import type { ZoneAbstract } from './zone/ZoneAbstract';
import type { Card } from './card/Card';
import type { IUser } from '../../Settings';
import type {
    IAllArenasForPlayerCardFilterProperties,
    IAllArenasForPlayerSpecificTypeCardFilterProperties
} from './zone/AllArenasZone';
import type { IInPlayCard } from './card/baseClasses/InPlayCard';
import type { ICardWithExhaustProperty, IPlayableCard } from './card/baseClasses/PlayableOrDeployableCard';
import type { IPlayerSerializedState, Zone } from '../Interfaces';
import type { ILeaderCard } from './card/propertyMixins/LeaderProperties';
import type { IBaseCard } from './card/BaseCard';
import { logger } from '../../logger';
import { ByoyomiTimer } from './actionTimer/ByoyomiTimer';
import { NoopActionTimer } from './actionTimer/NoopActionTimer';
import type { IByoyomiTimer } from './actionTimer/IByoyomiTimer';
import { PlayerTimeRemainingStatus } from './actionTimer/IActionTimer';
import type { IGameStatisticsTrackable } from '../../gameStatistics/GameStatisticsTracker';
import type { IAvailableSnapshotsState } from './snapshot/SnapshotInterfaces';
import { QuickUndoAvailableState } from './snapshot/SnapshotInterfaces';
import type { User } from '../../utils/user/User';
import { DefeatCreditTokensCostAdjuster } from './cost/DefeatCreditTokensCostAdjuster';

import { registerState, stateRefArray, stateRef, stateValue, type GameObjectId } from './GameObjectUtils';
import type { IInPlayZoneCardFilterProperties } from './zone/ConcreteOrMetaArenaZone';

export interface IPlayerState extends IGameObjectState {
    handZone: GameObjectId<HandZone>;
    resourceZone: GameObjectId<ResourceZone>;
    discardZone: GameObjectId<DiscardZone>;
    outsideTheGameZone: GameObjectId<OutsideTheGameZone>;
    baseZone: GameObjectId<BaseZone> | null;
    deckZone: GameObjectId<DeckZone>;
    leader: GameObjectId<ILeaderCard>;
    base: GameObjectId<IBaseCard>;
    passedActionPhase: boolean;
    // IDeckList is made up of arrays and GameObjectIds, so it's serializable.
    decklist: IDeckListForLoading;
    costAdjusters: GameObjectId<CostAdjuster>[];
}

@registerState()
export class Player extends GameObject implements IGameStatisticsTrackable {
    /** How many cards from each end of the deck go into a captured game state (e.g. for bug reports) */
    private static readonly CapturedDeckCardsPerEnd = 5;

    public user: IUser;
    private _lobbyUser?: User;
    public printedType: string;
    // TODO: INCOMPLETE
    public socket: any;
    public disconnected: boolean;
    public left: boolean;

    private canTakeActionsThisPhase: null;
    // STATE TODO: Does Deck need to be a GameObject?
    private decklistNames: Deck | null;
    public readonly actionTimer: IByoyomiTimer;

    public promptedActionWindows: { setup?: boolean; action: boolean; regroup: boolean };
    public hasResolvedAbilityThisTimepoint = false;

    public optionSettings: Partial<{ autoSingleTarget: boolean }>;
    private _promptState: PlayerPromptState;
    public opponent: Player;
    private playableZones: PlayableZone[];

    public activeForPreviousPrompt = false;
    private _rejectedOpponentUndoRequests = 0;
    private _undoRequestsBlocked = false;

    // eslint-disable-next-line @typescript-eslint/class-literal-property-style
    public override get alwaysTrackState(): boolean {
        return true;
    }

    @stateRef() private accessor _handZone: HandZone | null = null;
    public get handZone(): HandZone {
        return this._handZone;
    }

    @stateRef() private accessor _resourceZone: ResourceZone | null = null;
    public get resourceZone(): ResourceZone {
        return this._resourceZone;
    }

    @stateRef() private accessor _discardZone: DiscardZone | null = null;
    public get discardZone(): DiscardZone {
        return this._discardZone;
    }

    @stateRef() private accessor _outsideTheGameZone: OutsideTheGameZone | null = null;
    public get outsideTheGameZone(): OutsideTheGameZone {
        return this._outsideTheGameZone;
    }

    @stateRef() private accessor _baseZone: BaseZone | null = null;
    public get baseZone(): BaseZone | null {
        return this._baseZone;
    }

    @stateRef() private accessor _deckZone: DeckZone | null = null;
    public get deckZone(): DeckZone {
        return this._deckZone;
    }

    @stateRefArray() private accessor _deckLeaders: readonly ILeaderCard[] = [];

    public getSingleLeader(): ILeaderCard {
        Contract.assertEqual(this._deckLeaders.length, 1, `Expected exactly one leader but found ${this._deckLeaders.length}`);
        return this._deckLeaders[0];
    }

    public getAllDeckLeaders(): ILeaderCard[] {
        return this._deckLeaders as ILeaderCard[];
    }

    @stateRef() private accessor _base: IBaseCard | null = null;
    // LKI migration, temporary: the base is the live Card: card code compares it with event cards and attack
    // targets, which convert at D-40's flip.
    // D-40 types it as a base reference, and the flip makes it one; the engine and the test harness then read baseZone.base instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get base(): IBaseReference { return exposeCard(this._base); }`.
    public get base(): IBaseCard {
        return this._base;
    }

    @stateRefArray() private accessor _costAdjusters: readonly CostAdjuster[] = [];
    private get costAdjusters(): readonly CostAdjuster[] {
        return this._costAdjusters;
    }

    @stateValue() public accessor passedActionPhase: boolean | null = null;

    @stateValue() private accessor _decklist: IDeckListForLoading | null = null;
    public get decklist(): IDeckListForLoading {
        return this._decklist;
    }

    public get allCards() {
        return this._decklist.allCards.map((x) => this.game.getFromId(x));
    }

    public get tokens() {
        return this._decklist.tokens.map((x) => this.game.getFromId(x));
    }

    public get autoSingleTarget() {
        return this.optionSettings.autoSingleTarget;
    }

    public get promptState() {
        return this._promptState;
    }

    public get trackingId(): string {
        return this.id;
    }

    public get rejectedOpponentUndoRequests(): number {
        return this._rejectedOpponentUndoRequests;
    }

    public get undoRequestsBlocked(): boolean {
        return this._undoRequestsBlocked;
    }

    public get lobbyUser(): User | undefined {
        return this._lobbyUser;
    }

    public constructor(id: string, user: IUser, game: Game, useTimer = false) {
        super(game, user.username);

        Contract.assertNotNullLike(id);
        Contract.assertNotNullLike(user);
        Contract.assertNotNullLike(game);

        this.user = user;
        this.id = id;
        this.printedType = 'player';
        this.socket = null;
        this.disconnected = false;
        this.left = false;

        if (useTimer) {
            this.actionTimer = new ByoyomiTimer(
                this,
                this.game,
                () => this.game.onGameTimerExpired(this),
                () => this.game.sendTimerUpdatedGameStateToPlayers(),
                (status) => this.onMainTimerWarning(status)
            );
        } else {
            this.actionTimer = new NoopActionTimer();
        }

        this.canTakeActionsThisPhase = null;
        this._handZone = new HandZone(game, this);
        this._resourceZone = new ResourceZone(game, this);
        this._discardZone = new DiscardZone(game, this);
        // mainly used for staging tokens when they are created / removed
        this._outsideTheGameZone = new OutsideTheGameZone(game, this);
        // baseZone is already null from accessor init
        this._deckZone = new DeckZone(game, this);

        /** @type {Deck} */
        this.decklistNames = null;

        this.promptedActionWindows = user.promptedActionWindows || {
            // these flags represent phase settings
            action: true,
            regroup: true
        };
        this.optionSettings = user.settings.optionSettings;

        this._promptState = new PlayerPromptState(this);
    }

    /**
     * @override
     * @returns {this is Player}
     */
    public override isPlayer(): this is Player {
        return true;
    }

    public setLobbyUser(lobbyUser: User): void {
        Contract.assertIsNullLike(this._lobbyUser, 'lobbyUser is already set');
        this._lobbyUser = lobbyUser;
    }

    /**
     * Called by ByoyomiTimer when this player's main timer crosses a warning threshold.
     * Emits a chat alert, so that the player and their opponent are aware of the time
     * remaining, even for players that have the timer interface hidden.
     */
    private onMainTimerWarning(status: PlayerTimeRemainingStatus): void {
        if (status === PlayerTimeRemainingStatus.NoAlert) {
            return;
        }

        const secondsRemaining = status === PlayerTimeRemainingStatus.Danger
            ? ByoyomiTimer.MainTimeDangerSeconds
            : ByoyomiTimer.MainTimeWarningSeconds;
        const alertType = status === PlayerTimeRemainingStatus.Danger ? AlertType.Danger : AlertType.Warning;

        this.game.addAlert(alertType, '{0} has {1} seconds of main time remaining.', this, secondsRemaining);
    }

    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getArenaCards(filter: IAllArenasForPlayerCardFilterProperties = {}): ICurrentInPlayCardProperties[]`, returning `this.game.allArenas.getCards({ ...filter, controller: this }).map(viewOf)`.
    public getArenaCards(filter: IAllArenasForPlayerCardFilterProperties = {}) {
        return this.game.allArenas.getCards({ ...filter, controller: this });
    }

    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getInPlayCards(filter: IInPlayZoneCardFilterProperties = {}): ICurrentInPlayCardProperties[]`, returning `[...arenaCards, ...baseZoneCards].map(viewOf)`.
    public getInPlayCards(filter: IInPlayZoneCardFilterProperties = {}) {
        const arenaCards = this.game.allArenas.getCards({ ...filter, controller: this });
        const baseZoneCards = this.baseZone.getCards(filter);

        return [...arenaCards, ...baseZoneCards];
    }

    public hasSomeInPlayCard(filter: IInPlayZoneCardFilterProperties = {}) {
        return this.getInPlayCards(filter).length > 0;
    }

    public hasSomeInPlayUpgrade(filter: Omit<IInPlayZoneCardFilterProperties, 'type'> = {}) {
        return this.getInPlayCards({ ...filter, type: WildcardCardType.Upgrade }).length > 0;
    }

    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getLeaderCards(filter: Omit<IInPlayZoneCardFilterProperties, 'type'> = {}): ICurrentInPlayCardProperties[]`, over `getInPlayCards` as now.
    public getLeaderCards(filter: Omit<IInPlayZoneCardFilterProperties, 'type'> = {}) {
        const leaderFilter = [WildcardCardType.LeaderUnit, CardType.Leader, CardType.LeaderUpgrade];
        return this.getInPlayCards({ ...filter, type: leaderFilter });
    }

    public hasSomeLeaderCard(filter: Omit<IInPlayZoneCardFilterProperties, 'type'> = {}) {
        return this.getLeaderCards(filter).length > 0;
    }

    /**
     * @param {import('./zone/AllArenasZone').IAllArenasForPlayerSpecificTypeCardFilterProperties} filter
     */
    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getArenaUnits(filter: IAllArenasForPlayerSpecificTypeCardFilterProperties = {}): ICurrentUnitInPlayProperties[]`, returning `this.game.allArenas.getUnitCards({ ...filter, controller: this }).map(viewOf)`.
    public getArenaUnits(filter: IAllArenasForPlayerSpecificTypeCardFilterProperties = {}) {
        return this.game.allArenas.getUnitCards({ ...filter, controller: this });
    }

    public hasSomeArenaCard(filter: IAllArenasForPlayerCardFilterProperties) {
        return this.game.allArenas.hasSomeCard({ ...filter, controller: this });
    }

    public hasSomeArenaUnit(filter: IAllArenasForPlayerSpecificTypeCardFilterProperties = {}) {
        return this.game.allArenas.hasSomeCard({ ...filter, type: WildcardCardType.Unit, controller: this });
    }

    public get hasTheForce(): boolean {
        return this.baseZone.hasForceToken();
    }

    public get creditTokenCount(): number {
        return this.baseZone.credits.length;
    }

    public incrementRejectedOpponentUndoRequests() {
        this._rejectedOpponentUndoRequests++;
    }

    public setUndoRequestsBlocked(blocked: boolean) {
        this._undoRequestsBlocked = blocked;
    }

    /**
     * @param { String } title the title of the unit or leader to check for control of
     * @returns { boolean } true if this player controls a unit or leader with the given title
     */
    public controlsLeaderUnitOrUpgradeWithTitle(title: string): boolean {
        return this.hasSomeInPlayCard({ condition: (card) => card.title === title });
    }

    /**
     * @param { Trait } trait the trait to look for
     * @param { boolean } onlyUnique only unique card
     * @param { Card } otherThan excluded card
     * @returns { boolean } true if this player controls a card with the trait
     */
    public controlsCardWithTrait(trait: Trait, onlyUnique: boolean = false, otherThan: Card = undefined): boolean {
        return this.hasSomeInPlayCard({
            condition: (card) => (card.hasSomeTrait(trait) && (onlyUnique ? card.unique : true)),
            otherThan: otherThan
        });
    }

    /**
     * @param {ZoneName} zoneName
     * @returns {ZoneAbstract}
     */
    public getZone(zoneName: ZoneName): ZoneAbstract {
        switch (zoneName) {
            case ZoneName.Hand:
                return this.handZone;
            case ZoneName.Deck:
                return this.deckZone;
            case ZoneName.Discard:
                return this.discardZone;
            case ZoneName.Resource:
                return this.resourceZone;
            case ZoneName.Base:
                return this.baseZone;
            case ZoneName.OutsideTheGame:
                return this.outsideTheGameZone;
            case ZoneName.SpaceArena:
                return this.game.spaceArena;
            case ZoneName.GroundArena:
                return this.game.groundArena;
            default:
                Contract.fail(`Unknown zone: ${zoneName}`);
        }
    }

    /**
     * @param {ZoneName} zoneName
     * @returns {Card[]}
     */
    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getCardsInZone(zoneName: ZoneName): readonly ICurrentCardProperties[]`, each case returning its zone's `cards.map(viewOf)`.
    public getCardsInZone(zoneName: ZoneName): readonly Card[] {
        switch (zoneName) {
            case ZoneName.Hand:
                return this.handZone.cards;
            case ZoneName.Deck:
                Contract.assertNotNullLike(this.deckZone);
                return this.deckZone.cards;
            case ZoneName.Discard:
                return this.discardZone.cards;
            case ZoneName.Resource:
                return this.resourceZone.cards;
            case ZoneName.Base:
                return this.baseZone.cards;
            case ZoneName.OutsideTheGame:
                return this.outsideTheGameZone.cards;
            case ZoneName.SpaceArena:
                return this.game.spaceArena.getCards({ controller: this });
            case ZoneName.GroundArena:
                return this.game.groundArena.getCards({ controller: this });
            case ZoneName.Capture:
                return this.game.getAllCapturedCards(this);
            default:
                Contract.fail(`Unknown zone: ${zoneName}`);
        }
    }

    /**
     * Checks whether a card with a uuid matching the passed card is in the passed _(Array)
     */
    public isCardUuidInList<T extends Card>(list: T[], card: T) {
        return list.some((c) => {
            return c.uuid === card.uuid;
        });
    }

    /**
     * Checks whether a card with a name matching the passed card is in the passed list
     */
    public isCardNameInList<T extends Card>(list: T[], card: T) {
        return list.some((c) => {
            return c.title === card.title;
        });
    }

    /**
     * Removes a card with the passed uuid from a list. Returns an _(Array)
     */
    public removeCardByUuid<T extends Card>(list: T[], uuid: string) {
        return list.filter((card) => card.uuid !== uuid);
    }

    /**
     * Returns a card with the passed name in the passed list
     */
    public findCardByName<T extends Card>(list: T[], name: string) {
        return this.findCard(list, (card) => card.title === name);
    }

    /**
     * Returns a list of cards matching passed name
     */
    public findCardsByName<T extends Card>(list: T[], name: string) {
        return this.findCards(list, (card) => card.title === name);
    }

    /**
     * Returns a card with the passed uuid in the passed list
     */
    public findCardByUuid<T extends Card>(list: T[], uuid: string) {
        return this.findCard(list, (card) => card.uuid === uuid);
    }

    /**
     * Returns a card with the passed uuid from cardsInPlay
     * @param {String} uuid
     */
    public findCardInPlayByUuid(uuid: string) {
        return this.findCard(this.getArenaCards(), (card) => card.uuid === uuid);
    }

    /**
     * Returns a card which matches passed predicate in the passed list
     */
    public findCard<T extends Card>(cardList: T[], predicate: (card: T) => boolean): T | undefined {
        const cards = this.findCards(cardList, predicate);
        if (!cards || cards.length === 0) {
            return undefined;
        }

        return cards[0];
    }

    /**
     * Returns an Array of BaseCard which match passed predicate in the passed list
     */
    public findCards<T extends Card>(cardList: T[], predicate: (card: T) => boolean): T[] {
        Contract.assertNotNullLike(cardList);

        const cardsToReturn = [];

        cardList.forEach((card) => {
            if (predicate(card)) {
                cardsToReturn.push(card);
            }

            return cardsToReturn;
        });

        return cardsToReturn;
    }

    // TODO: add support for checking upgrades
    /**
     * Returns if a unit is in play that has the passed trait
     * @param {Trait} trait
     * @param {any} ignoreUnit
     * @returns {boolean} true/false if the trait is in play
     */
    // LKI migration, temporary: ignoreUnit is typed any, and card code hands it context.source, a live Card.
    // D-40's inputs step types it as a card, a reference or a view, and compares by card (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public isTraitInPlay(trait: Trait | Trait[], ignoreUnit: Card | ICardReference | ICardView = null): boolean`.
    public isTraitInPlay(trait: Trait | Trait[], ignoreUnit: any = null): boolean {
        return this.hasSomeArenaUnit({ trait, otherThan: ignoreUnit });
    }

    /**
     * Returns if a unit is in play that has the passed aspect
     * @param {Aspect} aspect
     * @param {any} ignoreUnit
     * @returns {boolean} true/false if the trait is in play
     */
    // LKI migration, temporary: ignoreUnit is typed any, and card code hands it context.source, a live Card.
    // D-40's inputs step types it as a card, a reference or a view, and compares by card (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public isAspectInPlay(aspect: Aspect | Aspect[], ignoreUnit: Card | ICardReference | ICardView = null): boolean`.
    public isAspectInPlay(aspect: Aspect | Aspect[], ignoreUnit: any = null): boolean {
        return this.hasSomeArenaUnit({ aspect, otherThan: ignoreUnit });
    }

    /**
     * Returns if a unit is in play that has the passed keyword
     * @param {KeywordName} keyword
     * @param {any} ignoreUnit
     * @returns {boolean} true/false if the trait is in play
     */
    // LKI migration, temporary: ignoreUnit is typed any, and card code hands it context.source, a live Card.
    // D-40's inputs step types it as a card, a reference or a view, and compares by card (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public isKeywordInPlay(keyword: KeywordName | KeywordName[], ignoreUnit: Card | ICardReference | ICardView = null): boolean`.
    public isKeywordInPlay(keyword: KeywordName | KeywordName[], ignoreUnit: any = null): boolean {
        return this.hasSomeArenaUnit({ keyword, otherThan: ignoreUnit });
    }

    /**
     * Returns true if any units or upgrades controlled by this player match the passed predicate
     * @param {Function} predicate - DrawCard => Boolean
     */
    public anyCardsInPlay(predicate: (card: Card) => boolean) {
        return this.game.allCards.some(
            (card) => card.controller === this && EnumHelpers.isArena(card.zoneName) && predicate(card)
        );
    }

    /**
     * Returns an Array of all unots and upgrades matching the predicate controlled by this player
     * @param {Function} predicate  - DrawCard => Boolean
     */
    public filterCardsInPlay(predicate: (card: Card) => boolean) {
        return this.game.allCards.filter(
            (card) => card.controller === this && EnumHelpers.isArena(card.zoneName) && predicate(card)
        );
    }

    public isActivePlayer() {
        return this.game.getActivePlayer() === this;
    }

    public hasInitiative() {
        return this.game.initiativePlayer === this;
    }

    public hasClaimedPlan() {
        return this.game.format === SwuGameFormat.FauxSuns && this.game.planCounterClaimedByPlayer === this;
    }

    public hasClaimedBlast() {
        return this.game.format === SwuGameFormat.FauxSuns && this.game.blastCounterClaimedByPlayer === this;
    }

    public assignIndirectDamageDealtToOpponents() {
        return this.hasOngoingEffect(EffectName.AssignIndirectDamageDealtToOpponents);
    }

    /**
     * Returns the total number of units and upgrades controlled by this player which match the passed predicate
     * @param {Function} predicate - DrawCard => Int
     */
    public getNumberOfCardsInPlay(predicate: (card: Card) => boolean) {
        return this.game.allCards.reduce((num, card) => {
            if (card.controller === this && EnumHelpers.isArena(card.zoneName) && predicate(card)) {
                return num + 1;
            }

            return num;
        }, 0);
    }

    /**
     * Checks whether the passed card is in a legal zone for the passed type of play
     * @param {Card} card
     * @param {PlayType} [playingType]
     */
    public isCardInPlayableZone(card: Card, playingType: PlayType = null) {
        return this.playableZones.some(
            (zone) => (!playingType || zone.playingType === playingType) && zone.includes(card)
        );
    }

    /**
     * @param {Card} card
     * @returns {PlayType=}
     */
    public findPlayType(card: Card): PlayType | undefined {
        const zone = this.playableZones.find((zone) => zone.includes(card));
        if (zone) {
            return zone.playingType;
        }

        return undefined;
    }

    /**
     * Returns a card in play under this player's control which matches (for uniqueness) the passed card
     * @param {import('./card/baseClasses/InPlayCard').IInPlayCard} card
     * @returns {import('./card/baseClasses/InPlayCard').IInPlayCard[]} Duplicates of passed card (does not check unique status)
     */
    public getDuplicatesInPlay(card: IInPlayCard): IInPlayCard[] {
        return this.getInPlayCards().filter((otherCard): otherCard is IInPlayCard =>
            otherCard.canBeInPlay() &&
            otherCard.title === card.title &&
            otherCard.subtitle === card.subtitle &&
            otherCard !== card
        );
    }

    /**
     * Returns ths top card of the player's deck
     * @returns {import('./card/baseClasses/PlayableOrDeployableCard').IPlayableCard | null} the Card, or null if the deck is empty
     */
    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getTopCardOfDeck(): ICurrentCardProperties | null`, returning `viewOf(this.deckZone.deck[0])` when the deck has a card.
    public getTopCardOfDeck(): IPlayableCard | null {
        if (this.drawDeck.length > 0) {
            return this.drawDeck[0];
        }
        return null;
    }

    /**
     * Returns ths top cards of the player's deck
     * @param {number} numCard
     * @returns {import('./card/baseClasses/PlayableOrDeployableCard').IPlayableCard[]} the Card, or null if the deck is empty
     */
    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getTopCardsOfDeck(numCard: number): ICurrentCardProperties[]`, returning `this.deckZone.deck.slice(0, cardsToGet).map(viewOf)`.
    public getTopCardsOfDeck(numCard: number): IPlayableCard[] {
        Contract.assertPositiveNonZero(numCard);
        const deckLength = this.drawDeck.length;
        const cardsToGet = Math.min(numCard, deckLength);

        if (this.drawDeck.length > 0) {
            return this.drawDeck.slice(0, cardsToGet);
        }
        return [];
    }

    /**
     * Draws the passed number of cards from the top of the deck into this players hand, shuffling if necessary
     * @param {number} numCards
     */
    public drawCardsToHand(numCards: number) {
        for (const card of this.drawDeck.slice(0, numCards)) {
            card.moveTo(ZoneName.Hand);
        }
    }

    public getStartingHandSize() {
        let startingHandSize = 6;
        if (this.hasOngoingEffect(EffectName.ModifyStartingHandSize)) {
            this.getOngoingEffectValues(EffectName.ModifyStartingHandSize).forEach((value) => {
                startingHandSize += value.amount;
            });
        }
        return startingHandSize;
    }

    // /**
    //  * Called when one of the players decks runs out of cards, removing 5 honor and shuffling the discard pile back into the deck
    //  * @param {String} deck - one of 'conflict' or 'dynasty'
    //  */
    // deckRanOutOfCards(deck) {
    //     let discardPile = this.getCardPile(deck + ' discard pile');
    //     let action = GameSystems.loseHonor({ amount: this.game.gameMode === GameMode.Skirmish ? 3 : 5 });
    //     if (action.canAffect(this, this.game.getFrameworkContext())) {
    //         this.game.addMessage(
    //             '{0}'s {1} deck has run out of cards, so they lose {2} honor',
    //             this,
    //             deck,
    //             this.game.gameMode === GameMode.Skirmish ? 3 : 5
    //         );
    //     } else {
    //         this.game.addMessage('{0}'s {1} deck has run out of cards', this, deck);
    //     }
    //     action.resolve(this, this.game.getFrameworkContext());
    //     this.game.queueSimpleStep(() => {
    //         discardPile.each((card) => this.moveCard(card, deck + ' deck'));
    //         if (deck === 'dynasty') {
    //             this.shuffleDynastyDeck();
    //         } else {
    //             this.shuffleConflictDeck();
    //         }
    //     });
    // }

    // /**
    //  * Moves the top card of the dynasty deck to the passed province
    //  * @param {String} zone - one of 'province 1', 'province 2', 'province 3', 'province 4'
    //  */
    // replaceDynastyCard(zone) {
    //     let province = this.getProvinceCardInProvince(zone);

    //     if (!province || this.getCardPile(zone).size() > 1) {
    //         return false;
    //     }
    //     if (this.dynastyDeck.size() === 0) {
    //         this.deckRanOutOfCards('dynasty');
    //         this.game.queueSimpleStep(() => this.replaceDynastyCard(zone));
    //     } else {
    //         let refillAmount = 1;
    //         if (province) {
    //             let amount = province.mostRecentOngoingEffect(EffectName.RefillProvinceTo);
    //             if (amount) {
    //                 refillAmount = amount;
    //             }
    //         }

    //         this.refillProvince(zone, refillAmount);
    //     }
    //     return true;
    // }

    // putTopDynastyCardInProvince(zone, facedown = false) {
    //     if (this.dynastyDeck.size() === 0) {
    //         this.deckRanOutOfCards('dynasty');
    //         this.game.queueSimpleStep(() => this.putTopDynastyCardInProvince(zone, facedown));
    //     } else {
    //         let cardFromDeck = this.dynastyDeck.first();
    //         this.moveCard(cardFromDeck, zone);
    //         cardFromDeck.facedown = facedown;
    //         return true;
    //     }
    //     return true;
    // }

    /**
     * Shuffles the deck
     */
    public shuffleDeck() {
        this.deckZone.shuffle(this.game.randomGenerator);
    }

    /**
     * Takes a decklist passed from the lobby, creates all the cards in it, and puts references to them in the relevant lists
     */
    public async prepareDecksAsync() {
        const preparedDecklist = await this.decklistNames.buildCardsAsync(this, this.game.cardDataGetter);

        this._base = this.game.getFromId(preparedDecklist.base);

        const deckLeaders = [this.game.getFromId(preparedDecklist.leader)];
        if (preparedDecklist.secondLeader) {
            deckLeaders.push(this.game.getFromId(preparedDecklist.secondLeader));
        }
        this._deckLeaders = deckLeaders;

        this.deckZone.initializeDeck(preparedDecklist.deckCards.map((x) => this.game.getFromId(x)));

        // set up playable zones now that all relevant zones are created
        // STATE: This _is_ OK for now, as the gameObject references are still kept, but ideally these would also be changed to Refs in the future.
        /** @type {PlayableZone[]} */
        this.playableZones = [
            new PlayableZone(PlayType.PlayFromHand, this.handZone),
            new PlayableZone(PlayType.Piloting, this.handZone),
            new PlayableZone(PlayType.Smuggle, this.resourceZone),
            new PlayableZone(PlayType.Plot, this.resourceZone),
        ];

        this._baseZone = new BaseZone(this.game, this, this.base, this.getAllDeckLeaders());

        this._decklist = preparedDecklist;
    }

    /**
     * Called when the Game object starts the game. Creates all cards on this players decklist, shuffles the decks and initialises player parameters for the start of the game
     */
    public async initialiseAsync() {
        this.opponent = this.game.getOtherPlayer(this);
        await this.prepareDecksAsync();
        this.game.generateToken(this, TokenCardName.Force);
    }

    /**
     * Adds the passed Cost Adjuster to this Player
     * @param source = OngoingEffectSource source of the adjuster
     * @param {CostAdjuster} costAdjuster
     */
    public addCostAdjuster(costAdjuster: CostAdjuster) {
        this._costAdjusters = [...this._costAdjusters, costAdjuster];
    }

    /**
     * Unregisters and removes the passed Cost Adjusters from this Player
     * @param {CostAdjuster} adjuster
     */
    public removeCostAdjuster(adjuster: CostAdjuster) {
        if (this.costAdjusters.includes(adjuster)) {
            adjuster.cancel();
            this._costAdjusters = this.costAdjusters.filter((r) => r !== adjuster);
        }
    }

    public updateCreditTokenCostAdjuster() {
        const creditTokenAdjusters = this.costAdjusters.filter((adjuster) =>
            adjuster.isCreditTokenAdjuster()
        );

        Contract.assertFalse(creditTokenAdjusters.length > 1, `Multiple credit token cost adjusters found on player ${this.id}`);

        if (this.creditTokenCount === 0 && creditTokenAdjusters.length > 0) {
            this.removeCostAdjuster(creditTokenAdjusters[0]);
        } else if (this.creditTokenCount > 0 && creditTokenAdjusters.length === 0) {
            const newAdjuster = new DefeatCreditTokensCostAdjuster(this.game, this);
            this.addCostAdjuster(newAdjuster);
        }
    }

    public addPlayableZone(type: PlayType, zone: Zone) {
        const playableZone = new PlayableZone(type, zone);
        this.playableZones.push(playableZone);
        return playableZone;
    }

    public removePlayableZone(zone: PlayableZone) {
        this.playableZones = this.playableZones.filter((l) => l !== zone);
    }

    /**
     * Returns the aspects for this player used for calculating costs (derived from base,
     * leader, and any active `ProvidesAspectsForCosts` ongoing effects on this player — e.g. The
     * Darksaber, Icon of Leadership).
     */
    public getAspectsForCosts() {
        const provided = this.getOngoingEffectValues<Aspect[]>(EffectName.ProvidesAspectsForCosts);
        return [
            ...this.getAllDeckLeaders().flatMap((leader) => leader.aspects),
            ...this.base.aspects,
            ...provided.flat(),
        ];
    }

    /**
     * Returns the aspects for this player's deck (derived from base and leader(s) only, not including
     * any active `ProvidesAspectsForCosts` ongoing effects on this player).
     */
    public getDeckAspects() {
        return [...this.getAllDeckLeaders().flatMap((leader) => leader.aspects), ...this.base.aspects];
    }

    public getPenaltyAspects(costAspects: Aspect[]): Aspect[] {
        if (!costAspects) {
            return [];
        }

        const playerAspects = this.getAspectsForCosts();

        const penaltyAspects = [];
        for (const aspect of costAspects) {
            const matchedIndex = playerAspects.indexOf(aspect);
            if (matchedIndex === -1) {
                penaltyAspects.push(aspect);
            } else {
                playerAspects.splice(matchedIndex, 1);
            }
        }

        return penaltyAspects;
    }

    public getCostAdjusters(): CostAdjuster[] {
        return [...this.costAdjusters];
    }

    /**
     * Called at the start of the Action Phase.  Resets some of the single round parameters
     */
    public resetForActionPhase() {
        this.passedActionPhase = false;
    }

    /**
     * Called at the end of the Action Phase.  Resets some of the single round parameters
     */
    public cleanupFromActionPhase() {
        this.passedActionPhase = null;
    }

    // showDeck() {
    //     this.showDeck = true;
    // }

    // /**
    //  * Called when a player drags and drops a card from one zone on the client to another
    //  * @param {String} cardId - the uuid of the dropped card
    //  * @param source
    //  * @param target
    //  */
    // drop(cardId, source, target) {
    //     var sourceList = this.getCardPile(source);
    //     var card = this.findCardByUuid(sourceList, cardId);

    //     // Dragging is only legal in manual mode, when the card is currently in source, when the source and target are different and when the target is a legal zone
    //     if (
    //         !this.game.manualMode ||
    //         source === target ||
    //         !this.isLegalZoneForCardTypes(card.types, target) ||
    //         card.zoneName !== source
    //     ) {
    //         return;
    //     }

    //     // Don't allow two province cards in one province
    //     if (
    //         card.isProvince &&
    //         target !== ZoneName.ProvinceDeck &&
    //         this.getCardPile(target).any((card) => card.isProvince)
    //     ) {
    //         return;
    //     }

    //     let display = 'a card';
    //     if (
    //         (card.isFaceup() && source !== ZoneName.Hand) ||
    //         [
    //             ZoneName.PlayArea,
    //             ZoneName.DynastyDiscardPile,
    //             ZoneName.ConflictDiscardPile,
    //             ZoneName.RemovedFromGame
    //         ].includes(target)
    //     ) {
    //         display = card;
    //     }

    //     this.game.addMessage('{0} manually moves {1} from their {2} to their {3}', this, display, source, target);
    //     this.moveCard(card, target);
    //     this.game.resolveGameState(true);
    // }

    /**
     * Checks whether card type is consistent with zone, checking for custom out-of-play zones
     * @param {CardType} cardType
     * @param {ZoneName | import('./Constants').MoveZoneDestination} zone
     */
    public isLegalZoneForCardType(cardType: CardType, zone: ZoneName | MoveZoneDestination) {
        const legalZonesForType = Helpers.defaultLegalZonesForCardTypeFilter(cardType);

        return legalZonesForType && EnumHelpers.cardZoneMatches(EnumHelpers.asConcreteZone(zone), legalZonesForType);
    }

    // get skillModifier() {
    //     return this.getOngoingEffectValues(EffectName.ChangePlayerSkillModifier).reduce((total, value) => total + value, 0);
    // }

    /**
     * Called by the game when the game starts, sets the players decklist
     * @param {Deck} deck
     */
    public selectDeck(deck: Deck) {
        this.decklistNames = deck;
    }

    /**
     * Returns the lobby deck assigned to this player
     * @returns {Deck | null} the deck or null if not set
     */
    public get lobbyDeck(): Deck | null {
        return this.decklistNames;
    }

    // TODO NOISY PR: rearrange this file into sections
    // LKI migration, temporary: hand, discard, resources and drawDeck return live Cards: zone queries hand out cards until D-40's
    // present switch, which needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public get hand(): readonly ICurrentCardProperties[]`, `public get discard(): readonly ICurrentCardProperties[]`, `public get resources(): readonly ICurrentExhaustableProperties[]` and `public get drawDeck(): readonly ICurrentCardProperties[]`, each returning its zone's cards `.map(viewOf)`.
    public get hand() {
        return this.handZone.cards;
    }

    public get discard() {
        return this.discardZone.cards;
    }

    public get resources() {
        return this.resourceZone.cards;
    }

    public get drawDeck(): readonly IPlayableCard[] {
        return this.deckZone?.deck;
    }

    /**
     * Returns the number of resources available to spend
     */
    public get readyResourceCount() {
        return this.resourceZone.readyResourceCount;
    }

    /**
     * Returns the number of exhausted resources
     */
    public get exhaustedResourceCount() {
        return this.resourceZone.exhaustedResourceCount;
    }

    /**
     * Moves a card from its current zone to the resource zone
     * @param {import('./card/baseClasses/PlayableOrDeployableCard').ICardWithExhaustProperty} card BaseCard
     * @param {boolean} exhaust Whether to exhaust the card. True by default.
     */
    public resourceCard(card: ICardWithExhaustProperty, exhaust: boolean = true) {
        card.moveTo(ZoneName.Resource);
        card.exhausted = exhaust;
    }

    /**
     * Exhaust the specified number of resources
     * @param {number} count
     * @param {import('./card/baseClasses/PlayableOrDeployableCard').ICardWithExhaustProperty[]} [priorityResources=[]]
     */
    // TODO: Create an ExhaustResourcesSystem
    public exhaustResources(count: number, priorityResources: ICardWithExhaustProperty[] = []) {
        const readyPriorityResources = priorityResources.filter((resource) => !resource.exhausted);
        const regularResourcesToReady = count - this.exhaustResourcesInList(readyPriorityResources, count);

        if (regularResourcesToReady > 0) {
            const readyRegularResources = this.resourceZone.readyResources;
            this.exhaustResourcesInList(readyRegularResources, regularResourcesToReady);
        }
    }

    /**
     * Returns how many resources were readied
     * @param {import('./card/baseClasses/PlayableOrDeployableCard').ICardWithExhaustProperty[]} resources
     * @param {number} count
     * @returns {number}
     */
    public exhaustResourcesInList(resources: readonly ICardWithExhaustProperty[], count: number): number {
        if (count < resources.length) {
            resources.slice(0, count).forEach((resource) => resource.exhaust());
            return count;
        }

        resources.forEach((resource) => resource.exhaust());
        return resources.length;
    }

    /**
     * Ready the specified number of resources
     * @param {number} count
     */
    public readyResources(count: number) {
        const exhaustedResources = this.resourceZone.exhaustedResources;
        for (let i = 0; i < Math.min(count, exhaustedResources.length); i++) {
            exhaustedResources[i].exhausted = false;
        }
    }

    /**
     * If possible, exhaust the given resource and ready another one instead
     * @param {import('./card/baseClasses/PlayableOrDeployableCard').ICardWithExhaustProperty} resource
     */
    public swapResourceReadyState(resource: ICardWithExhaustProperty) {
        Contract.assertTrue(resource.zoneName === ZoneName.Resource, 'Tried to exhaust a resource that is not in the resource zone');

        // The resource is already exhausted, do nothing
        if (resource.exhausted) {
            return;
        }

        // Find an exhausted resource to ready and swap the status
        const exhaustedResource = this.resources.find((card) => card.exhausted);
        if (exhaustedResource) {
            resource.exhaust();
            exhaustedResource.ready();
        }
    }

    /**
     * @param {AbilityContext} context
     * @param {number} amount
     */
    // LKI migration, temporary: returns live Cards: zone queries hand out cards until D-40's present switch, which
    // needs systems to accept views first.
    // The present switch makes them current views, and the engine and the test harness read the zones instead (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public getRandomResources(context: AbilityContext, amount: number): ICurrentExhaustableProperties[]`, returning `this.resourceZone.getCards().splice(0, amount).map(viewOf)`.
    public getRandomResources(context: AbilityContext, amount: number) {
        this.resourceZone.rearrangeResourceExhaustState(context);
        return this.resourceZone.getCards().splice(0, amount);
    }

    public get selectableCards() {
        return this._promptState.selectableCards;
    }

    public get selectedCards() {
        return this._promptState.selectedCards;
    }

    /**
     * Sets the passed cards as selected
     * @param {Card[]} cards
     */
    public setSelectedCards(cards: Card[]) {
        this._promptState.setSelectedCards(cards);
    }

    public clearSelectedCards() {
        this._promptState.clearSelectedCards();
    }

    /**
     * @param {Card[]} cards
     */
    public setSelectableCards(cards: Card[]) {
        this._promptState.setSelectableCards(cards);
    }

    public clearSelectableCards() {
        this._promptState.clearSelectableCards();
    }

    public getSummaryForHand(list, activePlayer) {
        // if (this.optionSettings.sortHandByName) {
        //     return this.getSortedSummaryForCardList(list, activePlayer);
        // }
        return this.getSummaryForZone(list, activePlayer);
    }

    /**
     * @param {ZoneName} zone
     * @param {Player} activePlayer
     */
    public getSummaryForZone(zone: ZoneName, activePlayer: Player) {
        Contract.assertFalse(zone === ZoneName.Deck, 'getSummaryForZone should not be called for the deck as it is not used in the UI');

        return this.getCardsInZone(zone)?.map((card) => {
            return card.getSummary(activePlayer);
        }) ?? [];
    }

    /**
     * The resource zone is hidden from the opponent, except for a card revealed to be played using Plot: for as long
     * as it stays revealed, every participant is shown it, with where it stands (a `PlotRevealStatus`) as
     * `revealedForPlot`.
     */
    private getResourcesSummary(activePlayer: Player) {
        const plotRevealStatuses = this.game.getPlotRevealStatuses();

        return this.getCardsInZone(ZoneName.Resource).map((card) => (
            plotRevealStatuses.has(card)
                ? { ...card.getSummary(activePlayer, true), revealedForPlot: plotRevealStatuses.get(card) }
                : card.getSummary(activePlayer)
        ));
    }

    public getSortedSummaryForCardList(list, activePlayer) {
        const cards = list.map((card) => card);
        cards.sort((a, b) => a.printedName.localeCompare(b.printedName));

        return cards.map((card) => {
            return card.getSummary(activePlayer);
        });
    }

    /**
     * @param {Card} card
     */
    public getCardSelectionState(card: Card) {
        return this._promptState.getCardSelectionState(card);
    }

    public getAttackerHighlightingState(card: Card) {
        return this._promptState.attackTargetingHighlightAttacker === card;
    }

    public currentPrompt() {
        return this._promptState.getState();
    }

    public setPrompt(prompt) {
        this._promptState.setPrompt(prompt);
    }

    public cancelPrompt() {
        this._promptState.cancelPrompt();
    }

    public isTopCardShown(activePlayer: Player = this) {
        if (activePlayer.drawDeck && activePlayer.drawDeck.length <= 0) {
            return false;
        }

        if (activePlayer === this) {
            return (
                this.getOngoingEffectValues(EffectName.ShowTopCard).includes(WildcardRelativePlayer.Any) ||
                this.getOngoingEffectValues(EffectName.ShowTopCard).includes(RelativePlayer.Self)
            );
        }

        return (
            this.getOngoingEffectValues(EffectName.ShowTopCard).includes(WildcardRelativePlayer.Any) ||
            this.getOngoingEffectValues(EffectName.ShowTopCard).includes(RelativePlayer.Opponent)
        );
    }

    public override getShortSummary() {
        return {
            ...super.getShortSummary(),
            type: ChatObjectType.Player,
        };
    }

    // TODO STATE SAVE: clean this up
    // /**
    //  * This information is passed to the UI
    //  * @param {Player} activePlayer
    //  */
    public getStateSummary(activePlayer) {
        const isActivePlayer = activePlayer === this;
        const promptState = isActivePlayer ? this._promptState.getState() : {};

        let isActionPhaseActivePlayer = null;
        if (this.game.actionPhaseActivePlayer != null) {
            isActionPhaseActivePlayer = this.game.actionPhaseActivePlayer === this;
        }

        const summary = {
            cardPiles: {
                hand: this.getSummaryForZone(ZoneName.Hand, activePlayer),
                outsideTheGame: this.getSummaryForZone(ZoneName.OutsideTheGame, activePlayer),
                capturedZone: this.getSummaryForZone(ZoneName.Capture, activePlayer),
                resources: this.getResourcesSummary(activePlayer),
                groundArena: this.getSummaryForZone(ZoneName.GroundArena, activePlayer),
                spaceArena: this.getSummaryForZone(ZoneName.SpaceArena, activePlayer),
                discard: this.getSummaryForZone(ZoneName.Discard, activePlayer),
                credits: this.getCreditsSummary(activePlayer),
                // we don't get the deck summary here, as it is not needed in the UI
            },
            disconnected: this.disconnected,
            hasInitiative: this.hasInitiative(),
            hasClaimedPlan: this.game.format === SwuGameFormat.FauxSuns ? this.hasClaimedPlan() : undefined,
            hasClaimedBlast: this.game.format === SwuGameFormat.FauxSuns ? this.hasClaimedBlast() : undefined,
            availableResources: this.readyResourceCount,
            leaders: this.getAllDeckLeaders().map((l) => l.getSummary(activePlayer)),
            base: this.base?.getSummary(activePlayer),
            id: this.id,
            left: this.left,
            name: this.name,
            // optionSettings: this.optionSettings,
            phase: this.game.currentPhase,
            promptedActionWindows: this.promptedActionWindows,
            // stats: this.getStats(),
            // only what the client shows: an opponent has no need for this player's settings or block list
            user: { id: this.user.id, username: this.user.username, cosmetics: this.user.cosmetics },
            promptState: promptState,
            isActionPhaseActivePlayer,
            clock: undefined,
            aspects: this.getDeckAspects(),
            forceToken: this.getForceTokenSummary(),
            credits: this.getCreditsSummary(activePlayer),
            turnTimeRemainingSeconds: this.actionTimer.turnTimeRemainingSeconds,
            mainTimeRemainingSeconds: this.actionTimer.mainTimeRemainingSeconds,
            timeRemainingStatus: this.actionTimer.timeRemainingStatus,
            timerIsRunning: this.actionTimer.isRunning,
            mainTimeGrant: this.actionTimer.lastMainTimeGrant,
            numCardsInDeck: this.drawDeck?.length,
            availableSnapshots: this.buildAvailableSnapshotsState(isActionPhaseActivePlayer),
            topCardOfDeck: undefined
        };

        if (this.isTopCardShown(activePlayer)) {
            const topCard = activePlayer.getTopCardOfDeck();
            summary.topCardOfDeck = topCard.getSummary(activePlayer, true);
        }

        return summary;
    }

    private getForceTokenSummary() {
        return {
            active: this.hasTheForce,
            uuid: this.hasTheForce ? this.baseZone.forceToken.uuid : undefined, // UUID is needed for selection on the client
            selectionState: this.hasTheForce ? this.getCardSelectionState(this.baseZone.forceToken) : undefined,
        };
    }

    private getCreditsSummary(activePlayer: Player) {
        return this.baseZone.credits.map((credit) => credit.getSummary(activePlayer));
    }

    private buildAvailableSnapshotsState(isActionPhaseActivePlayer = false): IAvailableSnapshotsState | null {
        if (!this.game.isUndoEnabled) {
            return null;
        }

        if (this.game.isUndoBlockedByGameEnd) {
            return {
                quickSnapshotAvailable: QuickUndoAvailableState.NoSnapshotAvailable,
                phaseSnapshotsAvailable: {
                    action: QuickUndoAvailableState.NoSnapshotAvailable,
                    regroup: QuickUndoAvailableState.NoSnapshotAvailable,
                },
            };
        }

        let availableActionSnapshots = this.countAvailableActionSnapshots();
        const hasStartOfCurrentActionSnapshot = isActionPhaseActivePlayer && availableActionSnapshots > 0;

        if (hasStartOfCurrentActionSnapshot) {
            // don't count the current snapshot in the history
            availableActionSnapshots -= 1;
        }

        return {
            startOfCurrentAction: hasStartOfCurrentActionSnapshot,
            actionSnapshots: availableActionSnapshots,
            actionPhaseSnapshots: this.game.countAvailablePhaseSnapshots(PhaseName.Action),
            regroupPhaseSnapshots: this.game.countAvailablePhaseSnapshots(PhaseName.Regroup),
            quickSnapshotAvailable: this.game.hasAvailableQuickSnapshot(this.id),
            phaseSnapshotsAvailable: {
                action: this.game.availablePhaseUndo(this.id, PhaseName.Action),
                regroup: this.game.availablePhaseUndo(this.id, PhaseName.Regroup),
            },
        };
    }

    public countAvailableActionSnapshots() {
        return this.game.countAvailableActionSnapshots(this.id);
    }

    public countAvailableManualSnapshots() {
        return this.game.countAvailableManualSnapshots(this.id);
    }

    /**
     * Captures a player's current state in readable format
     * @param player The player string object
     * @returns A simplified player state representation
     */
    public capturePlayerState(player: string): IPlayerSerializedState {
        const state: IPlayerSerializedState = {};
        try {
            Contract.assertNotNullLike(this.game, `Game object in capturePlayerState is null for player ${this.id}`);
            // Hand cards
            if (this.handZone && this.handZone.cards && this.handZone.cards.length > 0) {
                state.hand = this.handZone.cards.map((card) => card.internalName);
            }

            // Ground arena units
            const groundArenaCards = this.game.groundArena.getCards({ controller: this });
            if (groundArenaCards.length > 0) {
                state.groundArena = groundArenaCards
                    .filter((card) => !card.isLeaderUnit() && !card.isAttached())
                    .map((card) => Helpers.safeSerialize(this.game, () => card.captureCardState(), card.internalName));
            }
            // Space arena units
            const spaceArenaCards = this.game.spaceArena.getCards({ controller: this });
            if (spaceArenaCards.length > 0) {
                state.spaceArena = spaceArenaCards
                    .filter((card) => !card.isLeaderUnit() && !card.isAttached())
                    .map((card) => Helpers.safeSerialize(this.game, () => card.captureCardState(), card.internalName));
            }
            // Discard pile, top card first to match the test setup format (the zone stores the top card last)
            if (this.discardZone.count > 0) {
                state.discard = [...this.discardZone.cards].reverse().map((card) => card.internalName);
            }

            // Deck, top card first. A short deck is listed completely, otherwise only a few cards from the top and the bottom
            // to avoid excessive data, since effects mostly look at either end
            const deckCardNames = this.deckZone.cards.map((card) => card.internalName);
            if (deckCardNames.length > 2 * Player.CapturedDeckCardsPerEnd) {
                state.deck = {
                    topCards: deckCardNames.slice(0, Player.CapturedDeckCardsPerEnd),
                    bottomCards: deckCardNames.slice(-Player.CapturedDeckCardsPerEnd)
                };
            } else {
                state.deck = deckCardNames;
            }

            // Resources
            if (this.resourceZone.count > 0) {
                // If it's ready, just return the card name
                state.resources = this.resourceZone.cards.map((card) =>
                    (Helpers.safeSerialize(this.game, () =>
                        (!card.exhausted
                            ? card.internalName
                            : {
                                card: card.internalName,
                                exhausted: card.exhausted
                            }), card.internalName
                    )));
            }

            // Leader(s)
            const allLeaders = this.getAllDeckLeaders();
            state.leader = Helpers.safeSerialize(this.game, () => allLeaders[0].captureCardState(), null);
            if (allLeaders[1]) {
                state.secondLeader = Helpers.safeSerialize(this.game, () => allLeaders[1].captureCardState(), null);
            }

            // Base
            state.base = Helpers.safeSerialize(this.game, () => this.base.captureCardState(), null);

            // Initiative
            state.hasInitiative = this.hasInitiative();

            // Force Token
            state.hasForceToken = this.hasTheForce;

            // Credits
            if (this.creditTokenCount > 0) {
                state.credits = this.creditTokenCount;
            }
        } catch (error) {
            logger.error('Error capturing player state', {
                error: { message: error.message, stack: error.stack },
                playerId: this.id
            });
            throw error;
        }

        return state;
    }

    public override getGameObjectName(): string {
        return 'Player';
    }

    /** @override */
    public override toString() {
        return this.name;
    }
}

