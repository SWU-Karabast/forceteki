import type { ICardDataJson } from '../../../../utils/cardData/CardDataInterfaces';
import { PlotAbility } from '../../../abilities/keyword/PlotAbility';
import type { IAbilityPropsWithSystems, IConstantAbilityProps, IOngoingEffectGenerator, IPlayCostProperties, ISerializedCardState, NumericKeywordName } from '../../../Interfaces';
import OngoingEffectLibrary from '../../../ongoingEffects/OngoingEffectLibrary';
import type { AbilityContext } from '../../ability/AbilityContext';
import * as KeywordHelpers from '../../ability/KeywordHelpers';
import { KeywordWithNumericValue } from '../../ability/KeywordInstance';
import type { IAlternatePlayActionProperties, IPlayCardActionProperties, IPlayCardActionPropertiesBase, PlayCardAction } from '../../ability/PlayCardAction';
import type { PlayerOrCardAbility } from '../../ability/PlayerOrCardAbility';
import PreEnterPlayAbility from '../../ability/PreEnterPlayAbility';
import type { Aspect } from '../../Constants';
import { CardType, EffectName, KeywordName, PlayType, WildcardRelativePlayer, WildcardZoneName, ZoneName } from '../../Constants';

import type {
    ICostAdjusterProperties,
    IDamageUnitsCostAdjusterProperties,
    IDefeatResourcesCostAdjusterProperties,
    IForFreeCostAdjusterProperties,
    IIgnoreAllAspectsCostAdjusterProperties,
    IIgnoreSpecificAspectsCostAdjusterProperties,
    IIgnoreWildcardAspectsCostAdjusterProperties,
    IIncreaseOrDecreaseCostAdjusterProperties,
    IModifyPayStageCostAdjusterProperties
} from '../../cost/CostAdjuster';
import { CostAdjustType } from '../../cost/CostAdjuster';
import * as CostAdjusterFactory from '../../cost/CostAdjusterFactory';
import type { Restriction } from '../../ongoingEffect/effectImpl/Restriction';
import type { IPlayPermission } from '../../ongoingEffect/effectImpl/PlayPermission';
import type { IPlayUnitActionProperties } from '../../../actions/PlayUnitAction';
import { registerStateBase, statePrimitive } from '../../GameObjectUtils';
import type { Player } from '../../Player';
import { Contract } from '../../utils/Contract';
import { EnumHelpers } from '../../utils/EnumHelpers';
import { Helpers, type DistributiveOmit } from '../../utils/Helpers';
import { Card } from '../Card';
import type { ICardCanChangeControllers } from '../CardInterfaces';
import type { ICardWithCostProperty } from '../propertyMixins/Cost';
import type { ICost } from '../../cost/ICost';
import { GameSystemCost } from '../../cost/GameSystemCost';
import type { CardTargetSystem } from '../../gameSystem/CardTargetSystem';
import { getSelectCost } from '../../../costs/CostLibrary';

export type IPlayCardActionOverrides = Omit<IPlayCardActionPropertiesBase, 'playType'> &
  Pick<IPlayUnitActionProperties, 'enterPlayEffect' | 'enterPlayEffectSource'>;

// required for mixins to be based on this class
export type PlayableOrDeployableCardConstructor = new (...args: any[]) => PlayableOrDeployableCard;

/** Types of cost adjustment that a card can apply to its own play cost */
type ISelfCostAdjusterProperties =
  | IIncreaseOrDecreaseCostAdjusterProperties
  | IForFreeCostAdjusterProperties
  | IIgnoreAllAspectsCostAdjusterProperties
  | IIgnoreSpecificAspectsCostAdjusterProperties
  | IIgnoreWildcardAspectsCostAdjusterProperties
  | IModifyPayStageCostAdjusterProperties
  | IDefeatResourcesCostAdjusterProperties
  | IDamageUnitsCostAdjusterProperties;

/**
 * Properties for a constant ability that adjusts the cost to play the card itself. The type of adjustment is selected
 * with `costAdjustType`, and the remaining properties are specific to that type.
 */
export type IAdjustCostAbilityProps<TSource extends Card = Card> = DistributiveOmit<ISelfCostAdjusterProperties, 'cardTypeFilter' | 'match'> & {
    title: string;
    condition?: (context: AbilityContext<TSource>) => boolean;
};

export interface IDecreaseCostAbilityProps<TSource extends Card = Card> extends Omit<IIncreaseOrDecreaseCostAdjusterProperties, 'cardTypeFilter' | 'match' | 'costAdjustType'> {
    title: string;
    condition?: (context: AbilityContext<TSource>) => boolean;
}

export interface IIgnoreAllAspectPenaltiesProps<TSource extends Card = Card> extends Omit<IIgnoreAllAspectsCostAdjusterProperties, 'cardTypeFilter' | 'match' | 'costAdjustType'> {
    title: string;
    condition?: (context: AbilityContext<TSource>) => boolean;
}

export interface IIgnoreSpecificAspectPenaltyProps<TSource extends Card = Card> extends Omit<IIgnoreSpecificAspectsCostAdjusterProperties, 'cardTypeFilter' | 'match' | 'costAdjustType'> {
    title: string;
    ignoredAspect: Aspect;
    condition?: (context: AbilityContext<TSource>) => boolean;
}

export interface ICardWithExhaustProperty extends Card {
    get exhausted(): boolean;
    set exhausted(value: boolean);
    exhaust();
    ready();

    /** Whether the card's zone gives it a ready or exhausted state, so that `exhausted` can be read. */
    isExhaustedEnabledForZone(): boolean;
}

export interface IPlayableOrDeployableCard extends ICardWithExhaustProperty, ICardCanChangeControllers {
    getNumericKeywordTotal(keywordName: NumericKeywordName): number | null;
}

export interface IPlayableCard extends IPlayableOrDeployableCard, ICardWithCostProperty {
    getPlayCardActions(propertyOverrides?: IPlayCardActionOverrides): PlayCardAction[];
    getPlayCardFromOutOfPlayActions(propertyOverrides?: IPlayCardActionOverrides): PlayCardAction[];
    getPlayCardWithPlotAction(propertyOverrides?: IPlayCardActionOverrides): PlayCardAction;
    buildPlayCardAction(properties: IPlayCardActionProperties): PlayCardAction;
}

/**
 * Subclass of {@link Card} that represents shared features of all non-base cards.
 * Implements the basic pieces for a card to be able to be played (non-leader) or deployed (leader),
 * as well as exhausted status.
 */
@registerStateBase()
export class PlayableOrDeployableCard extends Card implements IPlayableOrDeployableCard {
    protected preEnterPlayAbilities: PreEnterPlayAbility[] = [];

    /**
     * Additional play costs that originate from this card's *own* abilities, registered via the ability
     * registrar's `addAdditionalPlayCost`. Because they are card abilities they are blanked while the card is
     * out of play (see {@link getAdditionalPlayCostAbilities}), and they are merged into every play action
     * generated for the card.
     *
     * This is distinct from additional play costs imposed by *other* effects (e.g. Saw Gerrera), which are
     * ongoing effects added in {@link PlayCardAction.getCosts} rather than tracked here.
     */
    protected additionalPlayCostAbilities: ICost[] = [];

    /**
     * Alternate play costs registered on this card (see `addAlternatePlayCost`). Each becomes an alternate
     * play action offered alongside the default, allowing the player to pay the alternate cost instead of
     * the resource cost.
     */
    protected alternatePlayCosts: IPlayCostProperties<this>[] = [];

    /**
     * The explicit `costName`s already registered for this card's additional/alternate play costs. Used to
     * guard against two play costs sharing a name and silently colliding on the same `context.costs` key.
     */
    private readonly registeredPlayCostNames = new Set<string>();

    @statePrimitive()
    private accessor _exhausted: boolean | null = null;

    public get exhausted(): boolean {
        this.assertPropertyEnabledForZone(this._exhausted, 'exhausted');
        return this._exhausted;
    }

    public set exhausted(val: boolean) {
        this.assertPropertyEnabledForZone(this._exhausted, 'exhausted');
        this.setExhaustedState(val);
    }

    /**
     * Whether the card's zone gives it a ready or exhausted state, so that {@link exhausted} can be read
     * without failing: a unit in an arena, a leader, or any card in the resource zone, but not a card in
     * hand or the discard pile, nor an upgrade attached to a unit. For code that has to ask without
     * knowing the zone, such as a last-known-information record.
     */
    public isExhaustedEnabledForZone(): boolean {
        return this._exhausted != null;
    }

    // see Card constructor for list of expected args
    public constructor(owner: Player, cardData: ICardDataJson) {
        super(owner, cardData);

        // this class is for all card types other than Base
        Contract.assertFalse(this.printedType === CardType.Base);

        // Register Plot keyword
        if (this.hasSomeKeyword(KeywordName.Plot)) {
            const plotProps = Object.assign(this.buildGeneralAbilityProps('keyword_plot'), PlotAbility.buildPlotAbilityProperties(this.title));
            const plotAbility = this.createTriggeredAbility(plotProps);
            plotAbility.registerEvents();
            this.triggeredAbilities = [...this.triggeredAbilities, plotAbility];
        }
    }

    public override getActions(): PlayerOrCardAbility[] {
        return super.getActions()
            .concat(this.getPlayCardActions())
            .concat(this.getPlayPermissionActions());
    }

    /**
     * Get the available "play card" actions for this card in its current zone. If `propertyOverrides` is provided, will generate the actions using the included overrides.
     *
     * Note that if the card is currently in an out-of-play zone, this will return nothing since cards cannot be played from out of play in normal circumstances.
     * If using an ability to grant an out-of-play action, use `getPlayCardFromOutOfPlayActions` which will generate the appropriate actions.
     * Actions granted by lasting play permissions come from `getPlayPermissionActions`.
     */
    public getPlayCardActions(propertyOverrides: IPlayCardActionOverrides = null): PlayCardAction[] {
        let playCardActions: PlayCardAction[] = [];

        if (this.zoneName === ZoneName.Hand) {
            playCardActions = playCardActions.concat(this.buildPlayCardActions(PlayType.PlayFromHand, propertyOverrides));
            if (this.hasSomeKeyword(KeywordName.Piloting)) {
                playCardActions = playCardActions.concat(this.buildPlayCardActions(PlayType.Piloting, propertyOverrides));
            }
        }

        if (this.zoneName === ZoneName.Resource && this.hasSomeKeyword(KeywordName.Smuggle)) {
            playCardActions = playCardActions.concat(this.buildPlayCardActions(PlayType.Smuggle, propertyOverrides));
        }

        return playCardActions;
    }

    /**
     * Get the "play card" actions granted by lasting play permissions on this card that apply to its current zone (e.g. Cobb Vanth).
     * Each permission is a separate modified play action, carrying only that permission's cost adjustment and
     * enter-play effect. Which player may use each action is checked by the action's requirements.
     */
    public getPlayPermissionActions(): PlayCardAction[] {
        return this.getOngoingEffectValues<IPlayPermission>(EffectName.GainPlayPermission)
            .filter((permission) => permission.zone === this.zoneName)
            .flatMap((permission) => this.getPlayCardFromOutOfPlayActions({
                playPermission: permission,
                costAdjusters: permission.adjustCost
                    ? [CostAdjusterFactory.create(this.game, permission.source, permission.adjustCost)]
                    : [],
                enterPlayEffect: permission.enterPlayEffect,
                enterPlayEffectSource: permission.source
            }));
    }

    /**
     * Get the available "play card" actions for this card in the current out-of-play zone.
     * This will generate an action to play the card from out of play even if it would normally not have one available.
     *
     * If `propertyOverrides` is provided, will generate the actions using the included overrides.
     */
    public getPlayCardFromOutOfPlayActions(propertyOverrides: IPlayCardActionOverrides = null) {
        Contract.assertFalse(
            [ZoneName.Hand, ZoneName.SpaceArena, ZoneName.GroundArena].includes(this.zoneName),
            `Attempting to get "play from out of play" actions for card ${this.internalName} in invalid zone: ${this.zoneName}`
        );

        let playCardActions = this.buildPlayCardActions(PlayType.PlayFromOutOfPlay, propertyOverrides);

        if (this.hasSomeKeyword(KeywordName.Piloting)) {
            playCardActions = playCardActions.concat(this.buildPlayCardActions(PlayType.Piloting, propertyOverrides));
        }

        return playCardActions;
    }

    public getPlayCardWithPlotAction(propertyOverrides: IPlayCardActionOverrides = null) {
        Contract.assertTrue(
            this.zoneName === ZoneName.Resource,
            `Attempting to get "play with plot" actions for card ${this.internalName} in invalid zone: ${this.zoneName}`
        );

        const actions = this.buildPlayCardActions(PlayType.Plot, propertyOverrides);

        Contract.assertArraySize(actions, 1, `Expected exactly one "play with plot" action for card ${this.internalName}, found ${actions.length}`);

        return actions[0];
    }

    protected buildPlayCardActions(playType: PlayType = PlayType.PlayFromHand, propertyOverrides: IPlayCardActionOverrides = null): PlayCardAction[] {
        // add this card's Exploit amount onto any that come from the property overrides
        const exploitValue = this.getNumericKeywordTotal(KeywordName.Exploit);
        const propertyOverridesWithExploit = Helpers.mergeNumericProperty(propertyOverrides, 'exploitValue', exploitValue);

        let defaultPlayAction: PlayCardAction = null;
        if (playType === PlayType.Piloting) {
            if (this.hasSomeKeyword(KeywordName.Piloting)) {
                defaultPlayAction = this.buildCheapestAlternatePlayAction(propertyOverridesWithExploit, KeywordName.Piloting, playType);
            }
        } else if (playType === PlayType.Smuggle) {
            if (this.hasSomeKeyword(KeywordName.Smuggle)) {
                defaultPlayAction = this.buildCheapestAlternatePlayAction(propertyOverridesWithExploit, KeywordName.Smuggle, playType);
            }
        } else {
            defaultPlayAction = this.buildPlayCardAction(this.applyAdditionalPlayCosts({ ...propertyOverridesWithExploit, playType }));
        }

        // if there's not a basic play action available for the requested play type, return nothing
        if (defaultPlayAction == null) {
            return [];
        }

        const actions: PlayCardAction[] = [defaultPlayAction];

        // Alternate play costs are offered alongside the default for the base play types only (not for
        // keyword-alternate play types like Smuggle/Piloting), and not when the card is blanked out of play.
        if (
            (playType === PlayType.PlayFromHand || playType === PlayType.PlayFromOutOfPlay) &&
            this.alternatePlayCosts.length > 0 &&
            !this.isBlankOutOfPlay()
        ) {
            actions.push(...this.buildAlternatePlayActions(playType, propertyOverridesWithExploit));
        }

        return actions;
    }

    /** This will calculate the cheapest possible play action for alternate play costs such as Smuggle or Piloting */
    protected buildCheapestAlternatePlayAction(propertyOverrides: IPlayCardActionOverrides = null, keyword: KeywordName, playType: PlayType) {
        Contract.assertTrue(this.hasSomeKeyword(keyword));

        // find all keywords, filtering out any with additional ability costs as those will be implemented manually (e.g. First Light)
        const keywords = this.getKeywordsWithCostValues(keyword)
            .filter((keyword) => !keyword.additionalCosts);

        const alternatePlayActions = keywords.map((keywordWithCostValue) => {
            const alternateActionProps: IAlternatePlayActionProperties = {
                ...propertyOverrides,
                playType: playType,
                alternatePlayActionResourceCost: keywordWithCostValue.cost,
                alternatePlayActionAspects: keywordWithCostValue.aspects
            };

            return this.buildPlayCardAction(this.applyAdditionalPlayCosts(alternateActionProps));
        });

        return KeywordHelpers.getCheapestPlayAction(playType, alternatePlayActions);
    }

    // can't do abstract due to mixins
    public buildPlayCardAction(properties: IPlayCardActionProperties): PlayCardAction {
        Contract.fail('This method should be overridden by the subclass');
    }

    /**
     * Registers an additional cost to be paid whenever this card is played. Called by the ability
     * registrar's `addAdditionalPlayCost`. See also {@link additionalPlayCostAbilities}.
     */
    protected registerAdditionalPlayCost(properties: IPlayCostProperties<this>): void {
        this.assertPlayCostNameUnused(properties);
        this.additionalPlayCostAbilities = this.additionalPlayCostAbilities.concat(this.buildPlayCost(properties));
    }

    /**
     * Registers an alternate way to play this card, surfaced as an extra play action alongside the default
     * (e.g. "you may play this by discarding a card insted of paying costs"). Called by the registrar's
     * `addAlternatePlayCost`. See {@link alternatePlayCosts}.
     */
    protected registerAlternatePlayCost(properties: IPlayCostProperties<this>): void {
        this.assertPlayCostNameUnused(properties);
        this.alternatePlayCosts = [...this.alternatePlayCosts, properties];
    }

    /**
     * Guards against two additional/alternate play costs on this card sharing an explicit `costName`, which
     * would silently collide on the same `context.costs` key and make one of the chosen cost targets
     * unretrievable. Only names that are explicitly set are checked (unnamed costs default to their game
     * system's name and aren't tracked here).
     */
    private assertPlayCostNameUnused(properties: IPlayCostProperties<this>): void {
        const { costName } = properties;
        if (costName == null) {
            return;
        }

        Contract.assertFalse(
            this.registeredPlayCostNames.has(costName),
            `Duplicate play cost name '${costName}' registered on ${this.internalName}. Each additional/alternate play cost must use a unique costName to avoid colliding in context.costs.`
        );
        this.registeredPlayCostNames.add(costName);
    }

    private buildPlayCost(properties: IPlayCostProperties<this>): ICost[] {
        if (properties.cost) {
            return Helpers.asArray(properties.cost);
        }

        if (properties.targetResolver) {
            const { immediateEffect, activePromptTitle, ...selectProperties } = properties.targetResolver;
            return [getSelectCost(
                immediateEffect as CardTargetSystem<AbilityContext<this>>,
                { ...selectProperties, name: properties.costName },
                activePromptTitle ?? properties.title ?? ''
            )];
        }

        return [new GameSystemCost(properties.immediateEffect, false, properties.costName)];
    }

    /**
     * Builds the extra play action(s) for this card's registered alternate play costs (see
     * `addAlternatePlayCost`). Each plays the card for free (printed cost suppressed) by paying its cost.
     *
     * An alternate play cost is meant to be paid *instead* of the card's other costs, so we deliberately do
     * not merge in this card's registered additional play costs here (unlike the default/keyword actions).
     * Note: additional costs imposed by an opponent's ongoing effect (e.g. Saw Gerrera) are added later in
     * {@link PlayCardAction.getCosts} and are not yet circumvented — see the linked issue.
     *
     * Playing for free bypasses all resource modifiers, so a play permission used by these actions keeps
     * its zone, players and enter-play effect but not its cost adjustment.
     */
    private buildAlternatePlayActions(
        playType: PlayType.PlayFromHand | PlayType.PlayFromOutOfPlay,
        propertyOverrides: IPlayCardActionOverrides
    ): PlayCardAction[] {
        const playPermission = propertyOverrides?.playPermission
            ? { ...propertyOverrides.playPermission, adjustCost: undefined }
            : undefined;

        return this.alternatePlayCosts.map((alternate) =>
            this.buildPlayCardAction({
                ...propertyOverrides,
                playType,
                playPermission,
                title: alternate.title,
                additionalCosts: this.buildPlayCost(alternate),
                costAdjusters: [CostAdjusterFactory.create(this.game, this, { costAdjustType: CostAdjustType.Free })],
            })
        );
    }

    /**
     * The additional play costs registered on this card (see `addAdditionalPlayCost`). These are card
     * abilities, so a card blanked out of play (all abilities lost) has none.
     */
    protected getAdditionalPlayCostAbilities(): ICost[] {
        return this.isBlankOutOfPlay() ? [] : this.additionalPlayCostAbilities;
    }

    /**
     * Merges this card's registered additional play costs (see `addAdditionalPlayCost`) into the
     * `additionalCosts` of a play action's properties. Applied at action-build time so the costs are
     * captured into the action's `createdWithProperties` and therefore preserved across `clone()`.
     */
    protected applyAdditionalPlayCosts<T extends IPlayCardActionPropertiesBase>(properties: T): T {
        const additionalPlayCostAbilities = this.getAdditionalPlayCostAbilities();
        if (additionalPlayCostAbilities.length === 0) {
            return properties;
        }

        return Helpers.mergeArrayProperty(properties, 'additionalCosts', additionalPlayCostAbilities);
    }

    public exhaust() {
        this.assertPropertyEnabledForZone(this._exhausted, 'exhausted');
        this.setExhaustedState(true);
    }

    public ready() {
        this.assertPropertyEnabledForZone(this._exhausted, 'exhausted');
        this.setExhaustedState(false);
    }

    /**
     * Exhausts or readies the card, telling the SWU-PGN writer when that changes it: paying a cost, readying N resources
     * and the resource row handing a ready state from a card that leaves it to another name no card in their events.
     */
    private setExhaustedState(exhausted: boolean) {
        if (this._exhausted === exhausted) {
            return;
        }
        this._exhausted = exhausted;
        this.game.swuPgnWriter?.onCardExhaustedChanged(this);
    }

    public override canBeExhausted(): this is IPlayableOrDeployableCard {
        return true;
    }

    /**
     * Checks if this card is restricted from being played by an opponent's effect.
     * Subclasses should override this to call the appropriate static method from their PlayAction class.
     * @param player The player attempting to play the card
     * @param context The context for restriction checks
     * @returns The Restriction blocking play, or null if not restricted
     */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    protected getPlayRestriction(player: Player, context: AbilityContext): Restriction | null {
        // Base implementation - should be overridden by subclasses
        return null;
    }

    /**
     * Checks if this card is blocked from being played by an opponent's effect
     * (e.g., Regional Governor naming this card, or Trade Route Taxation blocking events).
     * This is used to display the lock icon on cards that could be played but are blocked.
     * @param context The ability context to use for checking restrictions
     * @returns A string describing why the card is blocked (with source card name), or null if not blocked
     */
    public override getBlockedFromPlayReason(context: AbilityContext): string | null {
        // Only check if the card is not already in play
        if (EnumHelpers.isArena(this.zoneName)) {
            return null;
        }

        // Use the subclass implementation to check which restriction is blocking play.
        // Only surface restrictions applied by an opponent's card (not self-imposed play restrictions
        // like One in a Million's "can't be played from hand" condition).
        const playRestriction = this.getPlayRestriction(this.controller, context);
        if (playRestriction == null) {
            return null;
        }

        const restrictionSource = playRestriction.context?.source;
        if (restrictionSource == null || restrictionSource.controller === this.controller) {
            return null;
        }

        return `Blocked by ${restrictionSource.title}`;
    }

    public override getSummary(activePlayer: Player, overrideHidden: boolean = false) {
        return { ...super.getSummary(activePlayer, overrideHidden),
            exhausted: this._exhausted };
    }

    protected override buildSerializedCardState(): ISerializedCardState {
        const state = super.buildSerializedCardState();
        if (this._exhausted) {
            state.exhausted = true;
        }
        return state;
    }

    protected setExhaustEnabled(enabledStatus: boolean) {
        this._exhausted = enabledStatus ? true : null;
    }

    /**
     * For the "numeric" keywords (e.g. Raid), finds all instances of that keyword that are active
     * for this card and adds up the total of their effect values.
     * @returns value of the total effect if enabled, `null` if the effect is not present
     */
    public getNumericKeywordTotal(keywordName: NumericKeywordName): number | null {
        let keywordValueTotal = 0;

        for (const keyword of this.keywords.filter((keyword) => keyword.name === keywordName)) {
            Contract.assertTrue(keyword instanceof KeywordWithNumericValue);
            keywordValueTotal += keyword.value;
        }

        const multipliers = this.getOngoingEffectValues(EffectName.MultiplyNumericKeyword)
            .filter((value) => value.keyword === keywordName)
            .map((value) => value.multiplier);

        for (const multiplier of multipliers) {
            keywordValueTotal *= multiplier;
        }

        return keywordValueTotal > 0 ? keywordValueTotal : null;
    }

    /**
     * The passed player takes control of this card. If `moveTo` is provided, the card will be moved to that zone under the
     * player's control. If not, it will move to the same zone type it currently occupies but under the new controller.
     *
     * For example, if the card is current in the resource zone and `moveTo` is not provided, it will move to the new
     * controller's resource zone.
     *
     * If `newController` is the same as the current controller, nothing happens.
     *
     * @returns true if the controller was changed, false if it was the same
     */
    public takeControl(newController: Player, moveTo: ZoneName.SpaceArena | ZoneName.GroundArena | ZoneName.Resource | ZoneName.Base = null): boolean {
        if (newController === this.controller) {
            return false;
        }

        this.controller = newController;
        if (this.isTokenUpgrade()) {
            this.owner = newController;
        }

        const moveDestination = moveTo || this.zone.name;

        Contract.assertTrue(
            moveDestination === ZoneName.SpaceArena || moveDestination === ZoneName.GroundArena || moveDestination === ZoneName.Resource || moveDestination === ZoneName.Base,
            `Attempting to take control of card ${this.internalName} for player ${newController.name} in invalid zone: ${moveDestination}`
        );

        // if we're changing controller and staying in play, tell the arena to update our controller
        if (this.zone.name === ZoneName.GroundArena || this.zone.name === ZoneName.SpaceArena) {
            // if we're staying in the same arena, no move needed
            if (moveDestination === this.zoneName) {
                // register this transition with the engine so it can do uniqueness check if needed
                this.registerMove(this.zone.name);
            } else {
                this.moveTo(moveDestination);
            }
        } else {
            this.moveTo(moveDestination);
        }

        // update the context of all constant abilities so they are aware of the new controller
        for (const constantAbility of this.getConstantAbilities()) {
            if (constantAbility.registeredEffects) {
                for (const effect of constantAbility.registeredEffects) {
                    effect.refreshContext();
                }
            }
        }

        return true;
    }

    /** Create constant ability props on the card that adjusts its own cost under the given condition */
    protected generateAdjustCostAbilityProps(properties: IAdjustCostAbilityProps<this>): IConstantAbilityProps {
        const { title, condition, ...otherProps } = properties;

        const costAdjusterProps: ICostAdjusterProperties = {
            ...this.buildCostAdjusterGenericProperties(),
            ...otherProps
        };

        const effect = OngoingEffectLibrary.adjustCost(costAdjusterProps);
        return this.buildCostAdjusterAbilityProps(condition, title, effect);
    }

    /** Create constant ability props on the card that decreases its cost under the given condition */
    protected generateDecreaseCostAbilityProps(properties: IDecreaseCostAbilityProps<this>): IConstantAbilityProps {
        return this.generateAdjustCostAbilityProps({ ...properties, costAdjustType: CostAdjustType.Decrease });
    }

    /** Create constant ability props on the card that ignores all of its aspect penalties under the given condition */
    protected generateIgnoreAllAspectPenaltiesAbilityProps(properties: IIgnoreAllAspectPenaltiesProps<this>): IConstantAbilityProps {
        return this.generateAdjustCostAbilityProps({ ...properties, costAdjustType: CostAdjustType.IgnoreAllAspects });
    }

    /** Create constant ability props on the card that ignores specific aspect penalties under the given condition */
    protected generateIgnoreSpecificAspectPenaltiesAbilityProps(properties: IIgnoreSpecificAspectPenaltyProps<this>): IConstantAbilityProps {
        return this.generateAdjustCostAbilityProps({ ...properties, costAdjustType: CostAdjustType.IgnoreSpecificAspects });
    }

    protected createPreEnterPlayAbility<TSource extends Card = this>(properties: IAbilityPropsWithSystems<AbilityContext<TSource>>): PreEnterPlayAbility {
        return new PreEnterPlayAbility(this.game, this, Object.assign(this.buildGeneralAbilityProps('preEnterPlay'), properties));
    }

    private buildCostAdjusterGenericProperties() {
        return {
            cardTypeFilter: this.printedType,
            match: (card, adjusterSource) => card === adjusterSource
        };
    }

    private buildCostAdjusterAbilityProps(condition: (context: AbilityContext<this>) => boolean, title: string, ongoingEffect: IOngoingEffectGenerator): IConstantAbilityProps {
        const costAdjustAbilityProps: IConstantAbilityProps = {
            title,
            sourceZoneFilter: WildcardZoneName.Any,
            targetController: WildcardRelativePlayer.Any,
            condition,
            ongoingEffect,

            // this adjuster only changes the cost to play the card itself, so it isn't board state worth summarizing
            omitFromOngoingEffectSummary: true
        };

        return costAdjustAbilityProps;
    }
}

