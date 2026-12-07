import { GameSystem } from '../core/gameSystem/GameSystem';
import type { AbilityContext } from '../core/ability/AbilityContext';
import { ZoneName, DeckZoneDestination, PlayType, RelativePlayer, DamageType, TokenUnitName, TokenUpgradeName } from '../core/Constants';
import type { TriggeredAbilityContext } from '../core/ability/TriggeredAbilityContext';
import type { IAttachUpgradeProperties } from './AttachUpgradeSystem';
import { AttachUpgradeSystem } from './AttachUpgradeSystem';
import type { ICaptureProperties } from './CaptureSystem';
import { CaptureSystem } from './CaptureSystem';
import type { ICardAttackLastingEffectProperties } from './CardAttackLastingEffectSystem';
import { CardAttackLastingEffectSystem } from './CardAttackLastingEffectSystem';
import type { ICardLastingEffectProperties } from './CardLastingEffectSystem';
import { CardLastingEffectSystem } from './CardLastingEffectSystem';
import type { ICardPhaseLastingEffectProperties } from './CardPhaseLastingEffectSystem';
import { CardPhaseLastingEffectSystem } from './CardPhaseLastingEffectSystem';
import type { ICardTargetSystemProperties } from '../core/gameSystem/CardTargetSystem';
import type { ICardWhileSourceInPlayLastingEffectProperties } from './CardWhileSourceInPlayLastingEffectSystem';
import { CardWhileSourceInPlayLastingEffectSystem } from './CardWhileSourceInPlayLastingEffectSystem';
import type { IPlayModalCardProperties } from './ChooseModalEffectsSystem';
import { ChooseModalEffectsSystem } from './ChooseModalEffectsSystem';
import type { ICollectBountyProperties } from './CollectBountySystem';
import { CollectBountySystem } from './CollectBountySystem';
import type { IConditionalSystemProperties } from './ConditionalSystem';
import { ConditionalSystem } from './ConditionalSystem';
import type { ICreateTokenUnitProperties } from './CreateTokenUnitSystem';
import { CreateTokenUnitSystem } from './CreateTokenUnitSystem';
import type { IGiveTokenUpgradeProperties } from './GiveTokenUpgradeSystem';
import { GiveTokenUpgradeSystem } from './GiveTokenUpgradeSystem';
import type { IAbilityDamageProperties, ICombatDamageProperties, IDamageProperties, IExcessDamageProperties } from './DamageSystem';
import { DamageSystem } from './DamageSystem';
import type { IDefeatCardProperties } from './DefeatCardSystem';
import { DefeatCardSystem } from './DefeatCardSystem';
import type { IDefeatBaseProperties } from './DefeatBaseSystem';
import { DefeatBaseSystem } from './DefeatBaseSystem';
import type { IDelayedEffectProperties } from './DelayedEffectSystem';
import { DelayedEffectSystem, DelayedEffectType } from './DelayedEffectSystem';
import type { IDeployLeaderProperties } from './DeployLeaderSystem';
import { DeployLeaderSystem } from './DeployLeaderSystem';
import type { IDetachPilotProperties } from './DetachPilotSystem';
import { DetachPilotSystem } from './DetachPilotSystem';
import type { IDiscardCardsFromHandProperties } from './DiscardCardsFromHandSystem';
import { DiscardCardsFromHandSystem } from './DiscardCardsFromHandSystem';
import type { IDiscardEntireHandSystemProperties } from './DiscardEntireHandSystem';
import { DiscardEntireHandSystem } from './DiscardEntireHandSystem';
import type { IDiscardFromDeckProperties } from './DiscardFromDeckSystem';
import { DiscardFromDeckSystem } from './DiscardFromDeckSystem';
import type { IDiscardSpecificCardProperties } from './DiscardSpecificCardSystem';
import { DiscardSpecificCardSystem } from './DiscardSpecificCardSystem';
import type { IDistributeDamageSystemProperties } from './DistributeDamageSystem';
import { DistributeDamageSystem } from './DistributeDamageSystem';
import type { IDistributeTokenUpgradeSystemProperties } from './DistributeTokenUpgradeSystem';
import { DistributeTokenUpgradeSystem } from './DistributeTokenUpgradeSystem';
import type { IDistributeHealingSystemProperties } from './DistributeHealingSystem';
import { DistributeHealingSystem } from './DistributeHealingSystem';
import type { IDrawSpecificCardProperties } from './DrawSpecificCardSystem';
import { DrawSpecificCardSystem } from './DrawSpecificCardSystem';
import type { IDrawProperties } from './DrawSystem';
import { DrawSystem } from './DrawSystem';
import type { IExecuteHandlerSystemProperties } from './ExecuteHandlerSystem';
import { ExecuteHandlerSystem } from './ExecuteHandlerSystem';
import type { IExhaustResourcesProperties } from './ExhaustResourcesSystem';
import { ExhaustResourcesSystem } from './ExhaustResourcesSystem';
import type { IExhaustSystemProperties } from './ExhaustSystem';
import { ExhaustSystem } from './ExhaustSystem';
import type { IFlipDoubleSidedLeaderProperties } from './FlipDoubleSidedLeaderSystem';
import { FlipDoubleSidedLeaderSystem } from './FlipDoubleSidedLeaderSystem';
import type { IFrameworkDefeatCardProperties } from './FrameworkDefeatCardSystem';
import { FrameworkDefeatCardSystem } from './FrameworkDefeatCardSystem';
import type { IHealProperties } from './HealSystem';
import { HealSystem } from './HealSystem';
import type { IInitiateAttackProperties } from './InitiateAttackSystem';
import { InitiateAttackSystem } from './InitiateAttackSystem';
import type { ILookAtProperties } from './LookAtSystem';
import { LookAtSystem } from './LookAtSystem';
import type { ILookMoveDeckCardsTopOrBottomProperties } from './LookMoveDeckCardsTopOrBottomSystem';
import { LookMoveDeckCardsTopOrBottomSystem } from './LookMoveDeckCardsTopOrBottomSystem';
import type { IMoveCardProperties } from './MoveCardSystem';
import { MoveCardSystem } from './MoveCardSystem';
import type { IMoveUnitBetweenArenasProperties } from './MoveUnitBetweenArenasSystem';
import { MoveArenaType, MoveUnitBetweenArenasSystem } from './MoveUnitBetweenArenasSystem';
import type { INoActionSystemProperties } from './NoActionSystem';
import { NoActionSystem } from './NoActionSystem';
import type { IPlayCardProperties } from '../gameSystems/PlayCardSystem';
import { PlayCardSystem } from '../gameSystems/PlayCardSystem';
import type { IPlayerLastingEffectProperties } from './PlayerLastingEffectSystem';
import { PlayerLastingEffectSystem } from './PlayerLastingEffectSystem';
import type { IPlayerPhaseLastingEffectProperties } from './PlayerPhaseLastingEffectSystem';
import { PlayerPhaseLastingEffectSystem } from './PlayerPhaseLastingEffectSystem';
import type { IPlayMultipleCardsFromDeckProperties } from './PlayMultipleCardsFromDeckSystem';
import { PlayMultipleCardsFromDeckSystem } from './PlayMultipleCardsFromDeckSystem';
import type { IPlayMultipleCardsFromDiscardProperties } from './PlayMultipleCardsFromDiscardSystem';
import { PlayMultipleCardsFromDiscardSystem } from './PlayMultipleCardsFromDiscardSystem';
import type { IPlayMultipleCardsFromHandProperties } from './PlayMultipleCardsFromHandSystem';
import { PlayMultipleCardsFromHandSystem } from './PlayMultipleCardsFromHandSystem';
import type { IPutIntoPlayProperties } from './PutIntoPlaySystem';
import { PutIntoPlaySystem } from './PutIntoPlaySystem';
import type { IReadyResourcesSystemProperties } from './ReadyResourcesSystem';
import { ReadyResourcesSystem } from './ReadyResourcesSystem';
import type { IReadySystemProperties } from './ReadySystem';
import { ReadySystem } from './ReadySystem';
import type { IReplacementEffectSystemProperties } from './ReplacementEffectSystem';
import { ReplacementEffectSystem } from './ReplacementEffectSystem';
import type { IReplaceAttackerProperties } from './ReplaceAttackerSystem';
import { ReplaceAttackerSystem } from './ReplaceAttackerSystem';
import type { IRescueProperties } from './RescueSystem';
import { RescueSystem } from './RescueSystem';
import type { IResourceCardProperties } from './ResourceCardSystem';
import { ResourceCardSystem } from './ResourceCardSystem';
import type { IRevealProperties } from './RevealSystem';
import { RevealSystem } from './RevealSystem';
import type { ISearchDeckProperties } from './SearchDeckSystem';
import { SearchDeckSystem } from './SearchDeckSystem';
import type { ISelectCardProperties } from './SelectCardSystem';
import { SelectCardSystem } from './SelectCardSystem';
import type { ISequentialSystemProperties } from './SequentialSystem';
import { SequentialSystem } from './SequentialSystem';
import type { IShuffleDeckProperties } from './ShuffleDeckSystem';
import { ShuffleDeckSystem } from './ShuffleDeckSystem';
import type { ISimultaneousSystemProperties } from './SimultaneousSystem';
import { SimultaneousSystem } from './SimultaneousSystem';
import type { ITakeControlOfResourceProperties } from './TakeControlOfResourceSystem';
import { TakeControlOfResourceSystem } from './TakeControlOfResourceSystem';
import type { ITakeControlOfUnitProperties } from './TakeControlOfUnitSystem';
import { TakeControlOfUnitSystem } from './TakeControlOfUnitSystem';
import { WhenSourceLeavesPlayDelayedEffectSystem, type IWhenSourceLeavesPlayDelayedEffectProperties } from './WhenSourceLeavesPlayDelayedEffectSystem';
import type { IViewAndSelectCardsProperties, IViewCardWithPerCardButtonsProperties } from './ViewCardSystem';
import { ViewCardInteractMode } from './ViewCardSystem';
import type { IIndirectDamageToPlayerProperties } from './IndirectDamageToPlayerSystem';
import { IndirectDamageToPlayerSystem } from './IndirectDamageToPlayerSystem';
import type { ILoseGameProperties } from './LoseGameSystem';
import { LoseGameSystem } from './LoseGameSystem';
import type { IPayCardPrintedCostProperties } from './PayCardPrintedCostSystem';
import { PayCardPrintedCostSystem } from './PayCardPrintedCostSystem';
import type { IDeployAndAttachLeaderPilotProperties as IDeployAndAttachPilotLeaderProperties } from './DeployAndAttachPilotLeaderSystem';
import { DeployAndAttachPilotLeaderSystem as DeployAndAttachPilotLeaderSystem } from './DeployAndAttachPilotLeaderSystem';
import type { ISelectPlayerProperties } from './SelectPlayerSystem';
import { SelectPlayerSystem } from './SelectPlayerSystem';
import type { IChooseNumberProperties } from './ChooseNumberSystem';
import { ChooseNumberSystem } from './ChooseNumberSystem';
import type { ISelectChoiceProperties } from './SelectChoiceSystem';
import { SelectChoiceSystem } from './SelectChoiceSystem';
import type { ICardRoundLastingEffectProperties } from './CardRoundLastingEffectSystem';
import { CardRoundLastingEffectSystem } from './CardRoundLastingEffectSystem';
import type { IFlipAndAttachLeaderPilotProperties } from './FlipAndAttachPilotLeaderSystem';
import { FlipAndAttachPilotLeaderSystem } from './FlipAndAttachPilotLeaderSystem';
import type { IUseWhenDefeatedProperties } from './UseWhenDefeatedSystem';
import { UseWhenDefeatedSystem } from './UseWhenDefeatedSystem';
import type { ICreateForceTokenProperties } from './CreateForceTokenSystem';
import { CreateForceTokenSystem } from './CreateForceTokenSystem';
import { UseTheForceSystem } from './UseTheForceSystem';
import type { IPlayerTargetSystemProperties } from '../core/gameSystem/PlayerTargetSystem';
import { OptionalSystem, type IOptionalSystemProperties } from './OptionalSystem';
import type { IUseWhenPlayedProperties } from './UseWhenPlayedSystem';
import { UseWhenPlayedSystem } from './UseWhenPlayedSystem';
import type { IRandomSelectionSystemProperties } from './RandomSelectionSystem';
import { RandomSelectionSystem } from './RandomSelectionSystem';
import type { IDiscloseAspectsProperties } from './DiscloseAspectsSystem';
import { DiscloseAspectsSystem } from './DiscloseAspectsSystem';
import type { IInheritProperties } from './InheritSystem';
import { InheritSystem } from './InheritSystem';
import type { IPurgeProperties } from './PurgeSystem';
import { PurgeSystem } from './PurgeSystem';
import { AllCardsForPlayerLastingEffectSystem, type IAllCardsForPlayerLastingEffectProperties } from './AllCardsForPlayerLastingEffectSystem';
import type { IWinGameProperties } from './WinGameSystem';
import { WinGameSystem } from './WinGameSystem';
import type { ICreateCreditTokenProperties } from './CreateCreditTokenSystem';
import { CreateCreditTokenSystem } from './CreateCreditTokenSystem';
import type { ICardEffectResourcePaymentProperties } from './CardEffectResourcePaymentSystem';
import { CardEffectResourcePaymentSystem } from './CardEffectResourcePaymentSystem';
import type { IUseOnAttackProperties } from './UseOnAttackSystem';
import { UseOnAttackSystem } from './UseOnAttackSystem';
import type { ITakeControlOfCreditTokenProperties } from './TakeControlOfCreditTokenSystem';
import { TakeControlOfCreditTokenSystem } from './TakeControlOfCreditTokenSystem';
import type { IRevealAndDrawProperties } from './RevealAndDrawSystem';
import { RevealAndDrawSystem } from './RevealAndDrawSystem';
import type { PropsFactory } from '../Interfaces';

// allow block comments without spaces so we can have compact jsdoc descriptions in this file
/* eslint @stylistic/lines-around-comment: off */

// ////////////
// CARD
// ////////////
// export function addToken(propertyFactory: PropsFactory<AddTokenProperties> = {}) {
//     return new AddTokenAction(propertyFactory);
// }
export function attachUpgrade<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IAttachUpgradeProperties, TContext> = {}) {
    return new AttachUpgradeSystem<TContext>(propertyFactory);
}
export function attack<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IInitiateAttackProperties, TContext> = {}) {
    return new InitiateAttackSystem<TContext>(propertyFactory);
}
export function capture<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICaptureProperties, TContext> = {}) {
    return new CaptureSystem<TContext>(propertyFactory);
}
export function cardLastingEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICardLastingEffectProperties, TContext>) {
    return new CardLastingEffectSystem<TContext>(propertyFactory);
}
export function collectBounty<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICollectBountyProperties, TContext>) {
    return new CollectBountySystem<TContext>(propertyFactory);
}
/** Helper specifically for cases when the dealt damage needs to count as combat damage (these cases are very rare, use damage() by default) */
export function combatDamage<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<ICombatDamageProperties, 'type'>, TContext>) {
    return new DamageSystem<TContext, IDamageProperties>(
        GameSystem.appendToPropertiesOrPropertyFactory<ICombatDamageProperties, 'type'>(
            propertyFactory,
            { type: DamageType.Combat }
        ));
}
export type ICreateTokenUnitFactoryProperties = Omit<ICreateTokenUnitProperties, 'tokenType'>;
function createTokenUnit<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext>, tokenType: TokenUnitName) {
    return new CreateTokenUnitSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<ICreateTokenUnitProperties, 'tokenType'>(propertyFactory, { tokenType })
    );
}
export function createBattleDroid<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.BattleDroid);
}
export function createCloneTrooper<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.CloneTrooper);
}
export function createXWing<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.XWing);
}
export function createTieFighter<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.TIEFighter);
}
export function createSpy<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.Spy);
}
export function createMandalorian<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.Mandalorian);
}
export function createBeast<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateTokenUnitFactoryProperties, TContext> = {}) {
    return createTokenUnit<TContext>(propertyFactory, TokenUnitName.Beast);
}
export function createCreditToken<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateCreditTokenProperties, TContext> = {}) {
    return new CreateCreditTokenSystem<TContext>(propertyFactory);
}
export function theForceIsWithYou<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICreateForceTokenProperties, TContext> = {}) {
    return new CreateForceTokenSystem<TContext>(propertyFactory);
}
export function useTheForce<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayerTargetSystemProperties, TContext> = {}) {
    return new UseTheForceSystem<TContext>(propertyFactory);
}
export function damage<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IAbilityDamageProperties, 'type' | 'indirect'>, TContext>) {
    return new DamageSystem<TContext, IDamageProperties>(
        GameSystem.appendToPropertiesOrPropertyFactory<IAbilityDamageProperties, 'type'>(
            propertyFactory,
            { type: DamageType.Ability }
        ));
}
export function delayedCardEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IDelayedEffectProperties, 'delayedEffectType'>>) {
    return new DelayedEffectSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IDelayedEffectProperties, 'delayedEffectType'>(
            propertyFactory,
            { delayedEffectType: DelayedEffectType.Card }
        ));
}
export function detachPilot<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDetachPilotProperties, TContext> = {}) {
    return new DetachPilotSystem<TContext>(propertyFactory);
}
export function distributeDamageAmong<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDistributeDamageSystemProperties, TContext>) {
    return new DistributeDamageSystem<TContext>(propertyFactory);
}
export function distributeHealingAmong<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDistributeHealingSystemProperties, TContext>) {
    return new DistributeHealingSystem<TContext>(propertyFactory);
}
export type IDistributeTokenUpgradeFactoryProperties<TContext extends AbilityContext = AbilityContext> = Omit<IDistributeTokenUpgradeSystemProperties<TContext>, 'tokenType'>;
function distributeTokenUpgradeAmong<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDistributeTokenUpgradeFactoryProperties<TContext>, TContext>, tokenType: TokenUpgradeName) {
    return new DistributeTokenUpgradeSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IDistributeTokenUpgradeSystemProperties<TContext>, 'tokenType'>(propertyFactory, { tokenType })
    );
}
export function distributeExperienceAmong<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDistributeTokenUpgradeFactoryProperties<TContext>, TContext>) {
    return distributeTokenUpgradeAmong<TContext>(propertyFactory, TokenUpgradeName.Experience);
}
export function distributeAdvantageAmong<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDistributeTokenUpgradeFactoryProperties<TContext>, TContext>) {
    return distributeTokenUpgradeAmong<TContext>(propertyFactory, TokenUpgradeName.Advantage);
}
export function distributeWeaknessAmong<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDistributeTokenUpgradeFactoryProperties<TContext>, TContext>) {
    return distributeTokenUpgradeAmong<TContext>(propertyFactory, TokenUpgradeName.Weakness);
}
export function deploy<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDeployLeaderProperties, TContext> = {}) {
    return new DeployLeaderSystem<TContext>(propertyFactory);
}
export function deployAndAttachPilotLeader<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDeployAndAttachPilotLeaderProperties, TContext>) {
    return new DeployAndAttachPilotLeaderSystem<TContext>(propertyFactory);
}
export function defeat<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDefeatCardProperties, TContext> = {}) {
    return new DefeatCardSystem<TContext>(propertyFactory);
}
export function defeatBase<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDefeatBaseProperties, TContext> = {}) {
    return new DefeatBaseSystem<TContext>(propertyFactory);
}
export function discardFromDeck<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDiscardFromDeckProperties, TContext> = {}) {
    return new DiscardFromDeckSystem<TContext>(propertyFactory);
}
export function discardSpecificCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDiscardSpecificCardProperties, TContext> = {}) {
    return new DiscardSpecificCardSystem<TContext>(propertyFactory);
}
/** Helper specifically for cases when the dealt damage needs to count as excess combat damage (these cases are very rare, use damage() by default) */
export function excessDamage<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IExcessDamageProperties, 'type'>, TContext>) {
    return new DamageSystem<TContext, IDamageProperties>(
        GameSystem.appendToPropertiesOrPropertyFactory<IExcessDamageProperties, 'type'>(
            propertyFactory,
            { type: DamageType.Excess }
        ));
}
// export function discardFromPlay(propertyFactory: PropsFactory<DiscardFromPlayProperties> = {}) {
//     return new DiscardFromPlayAction(propertyFactory);
// }
export function exhaust<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IExhaustSystemProperties, TContext> = {}) {
    return new ExhaustSystem<TContext>(propertyFactory);
}
export function flipAndAttachPilotLeader<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IFlipAndAttachLeaderPilotProperties, TContext>) {
    return new FlipAndAttachPilotLeaderSystem<TContext>(propertyFactory);
}
export function flipDoubleSidedLeader<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IFlipDoubleSidedLeaderProperties, TContext> = {}) {
    return new FlipDoubleSidedLeaderSystem<TContext>(propertyFactory);
}
export function forThisPhaseCardEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICardPhaseLastingEffectProperties, TContext>) {
    return new CardPhaseLastingEffectSystem<TContext>(propertyFactory);
}
export function forThisRoundCardEffect<TContext extends AbilityContext = AbilityContext>(propertyFactor: PropsFactory<ICardRoundLastingEffectProperties, TContext>) {
    return new CardRoundLastingEffectSystem<TContext>(propertyFactor);
}
export function forThisAttackCardEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICardAttackLastingEffectProperties, TContext>) {
    return new CardAttackLastingEffectSystem<TContext>(propertyFactory);
}
export function frameworkDefeat<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IFrameworkDefeatCardProperties, TContext>) {
    return new FrameworkDefeatCardSystem<TContext>(propertyFactory);
}
export type IGiveTokenUpgradeFactoryProperties = Omit<IGiveTokenUpgradeProperties, 'tokenType'>;
/**
 * Gives a token upgrade whose type is supplied in the properties, so it can be decided at
 * resolution time (e.g. "give another one of those tokens"). When the type is fixed, prefer
 * giveExperience / giveShield / giveAdvantage / giveWeakness.
 */
export function giveTokenUpgrade<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IGiveTokenUpgradeProperties, TContext>) {
    return new GiveTokenUpgradeSystem<TContext>(propertyFactory);
}
function giveTokenUpgradeOfType<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IGiveTokenUpgradeFactoryProperties, TContext>, tokenType: TokenUpgradeName) {
    return giveTokenUpgrade<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IGiveTokenUpgradeProperties, 'tokenType'>(propertyFactory, { tokenType })
    );
}
export function giveExperience<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IGiveTokenUpgradeFactoryProperties, TContext> = {}) {
    return giveTokenUpgradeOfType<TContext>(propertyFactory, TokenUpgradeName.Experience);
}
export function giveShield<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IGiveTokenUpgradeFactoryProperties, TContext> = {}) {
    return giveTokenUpgradeOfType<TContext>(propertyFactory, TokenUpgradeName.Shield);
}
export function giveAdvantage<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IGiveTokenUpgradeFactoryProperties, TContext> = {}) {
    return giveTokenUpgradeOfType<TContext>(propertyFactory, TokenUpgradeName.Advantage);
}
export function giveWeakness<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IGiveTokenUpgradeFactoryProperties, TContext> = {}) {
    return giveTokenUpgradeOfType<TContext>(propertyFactory, TokenUpgradeName.Weakness);
}
export function heal<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IHealProperties, TContext>) {
    return new HealSystem<TContext>(propertyFactory);
}
export function indirectDamageToPlayer<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IIndirectDamageToPlayerProperties, TContext>) {
    return new IndirectDamageToPlayerSystem<TContext>(propertyFactory);
}
export function lookAt<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<ILookAtProperties, 'interactMode'>, TContext> = {}) {
    return new LookAtSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<ILookAtProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.ViewOnly }
        )
    );
}
export function lookAtAndChooseOption<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IViewCardWithPerCardButtonsProperties, 'interactMode'>, TContext>) {
    return new LookAtSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IViewCardWithPerCardButtonsProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.PerCardButtons }
        )
    );
}
export function lookAtAndSelectCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IViewAndSelectCardsProperties, 'interactMode'>, TContext>) {
    return new LookAtSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IViewAndSelectCardsProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.SelectCards }
        )
    );
}
export function lookMoveDeckCardsTopOrBottom<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ILookMoveDeckCardsTopOrBottomProperties, TContext>) {
    return new LookMoveDeckCardsTopOrBottomSystem<TContext>(propertyFactory);
}
export function moveCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IMoveCardProperties, TContext>) {
    return new MoveCardSystem<TContext>(propertyFactory);
}
export function moveToBottomOfDeck<TContext extends AbilityContext = AbilityContext>(propertyFactory: Omit<PropsFactory<IMoveCardProperties, TContext>, 'destination'> = {}) {
    return new MoveCardSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IMoveCardProperties, 'destination'>(
            propertyFactory,
            { destination: DeckZoneDestination.DeckBottom }
        )
    );
}
export function moveToTopOfDeck<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICardTargetSystemProperties, TContext> = {}) {
    return new MoveCardSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IMoveCardProperties, 'destination'>(
            propertyFactory,
            { destination: DeckZoneDestination.DeckTop }
        )
    );
}
export function moveUnitFromGroundToSpace<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IMoveUnitBetweenArenasProperties, 'moveType'>, TContext> = {}) {
    return new MoveUnitBetweenArenasSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IMoveUnitBetweenArenasProperties, 'moveType'>(
            propertyFactory,
            { moveType: MoveArenaType.GroundToSpace }
        )
    );
}
export function moveUnitFromSpaceToGround<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IMoveUnitBetweenArenasProperties, 'moveType'>, TContext> = {}) {
    return new MoveUnitBetweenArenasSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IMoveUnitBetweenArenasProperties, 'moveType'>(
            propertyFactory,
            { moveType: MoveArenaType.SpaceToGround }
        )
    );
}
export function payCardPrintedCost<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPayCardPrintedCostProperties, TContext>) {
    return new PayCardPrintedCostSystem<TContext>(propertyFactory);
}
/**
 * default resetOnCancel = false
 */
export function playCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayCardProperties, TContext>) {
    return new PlayCardSystem(propertyFactory);
}
export function playCardFromHand<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IPlayCardProperties, 'playType' | 'optional'>, TContext>) {
    // TODO: implement playing with smuggle and from non-standard zones(discard(e.g. Palpatine's Return), top of deck(e.g. Ezra Bridger), etc.) as part of abilities with another function(s)
    // TODO: implement a "nested" property in PlayCardSystem that controls whether triggered abilities triggered by playing the card resolve after that card play or after the whole ability
    // playType automatically defaults to PlayFromHand
    return new PlayCardSystem(propertyFactory);
}
export function playCardFromOutOfPlay<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IPlayCardProperties, 'playType' | 'optional'>, TContext>) {
    return new PlayCardSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IPlayCardProperties, 'playType'>(
            propertyFactory,
            { playType: PlayType.PlayFromOutOfPlay }
        )
    );
}

export function chooseModalEffects<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayModalCardProperties, TContext>) {
    return new ChooseModalEffectsSystem<TContext>(propertyFactory);
}
export function exhaustResources<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IExhaustResourcesProperties, TContext>) {
    return new ExhaustResourcesSystem<TContext>(propertyFactory);
}

/**
 * Pays resources, levering all the benefits of resource cost logic, including cost adjustment.
 *
 * Most abilities that say "pay X resources" should use this function because it allows the player
 * to use Credit tokens while paying resources.
 */
export function payResources<TContext extends AbilityContext = AbilityContext>(
    propertyFactory: PropsFactory<ICardEffectResourcePaymentProperties, TContext>
) {
    return new CardEffectResourcePaymentSystem<TContext>(propertyFactory);
}

/**
 * Pays resources without tapping into cost adjustment logic.
 *
 * Only use this function for cases that have a "for each resource paid this way" clause.
 * Credit tokens provide no benefit to the player in those cases because they don't count
 * as a resource paid.
 */
export function payResourcesWithoutAdjustment<TContext extends AbilityContext = AbilityContext>(
    propertyFactory: PropsFactory<Omit<IExhaustResourcesProperties, 'isCost'>, TContext>
) {
    // This is an awkward workaround for the fact that some card effects provide no benefit to the player if they pay
    // for the effect with credits. For example, Emergency Powers cannot grant experience tokens if the player pays with
    // credits, only with resources. So we want to avoid getting the cost adjuster logic involved at all for those cases.
    return new ExhaustResourcesSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IExhaustResourcesProperties, 'isCost'>(
            propertyFactory,
            { isCost: true }
        )
    );
}

/**
 * default status = ordinary
 */
export function putIntoPlay<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPutIntoPlayProperties, TContext>) {
    return new PutIntoPlaySystem<TContext>(propertyFactory);
}
// /**
//  * default status = ordinary
//  */
// export function opponentPutIntoPlay(propertyFactory: PropsFactory<OpponentPutIntoPlayProperties> = {}) {
//     return new OpponentPutIntoPlayAction(propertyFactory, false);
// }
export function ready<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IReadySystemProperties, TContext> = {}) {
    return new ReadySystem<TContext>(propertyFactory);
}
export function rescue<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IRescueProperties, TContext> = {}) {
    return new RescueSystem<TContext>(propertyFactory);
}

/**
 * default changePlayers = false
 */
export function resourceCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IResourceCardProperties, TContext> = {}) {
    return new ResourceCardSystem<TContext>(propertyFactory);
}
// export function removeFromGame(propertyFactory: PropsFactory<RemoveFromGameProperties> = {}) {
//     return new RemoveFromGameAction(propertyFactory);
// }
// export function resolveAbility(propertyFactory: PropsFactory<ResolveAbilityProperties>) {
//     return new ResolveAbilityAction(propertyFactory);
// }
// /**
//  * default bottom = false
//  */
// export function returnToDeck(propertyFactory: PropsFactory<ReturnToDeckProperties> = {}) {
//     return new ReturnToDeckAction(propertyFactory);
// }

/**
 * Returns a card to the player's hand from any arena, discard pile, or resources.
 */
export function returnToHand<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IMoveCardProperties, 'destination' | 'shuffle' | 'shuffleMovedCards'>, TContext> = {}) {
    return new MoveCardSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IMoveCardProperties, 'destination'>(
            propertyFactory,
            { destination: ZoneName.Hand }
        )
    );
}

export function disclose<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDiscloseAspectsProperties, TContext>) {
    return new DiscloseAspectsSystem<TContext>(propertyFactory);
}

/**
 * The player may purge another card with the given trait from their discard pile ("inherit [trait]").
 * The resolved event carries the trait as `inheritedTrait` and the purged card as `inheritedCard`.
 */
export function inherit<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IInheritProperties, TContext>) {
    return new InheritSystem<TContext>(propertyFactory);
}

/**
 * Purges a card (removes it from the game) from its owner's discard pile, hand or deck.
 */
export function purge<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPurgeProperties, TContext> = {}) {
    return new PurgeSystem<TContext>(propertyFactory);
}

/**
 * Makes the target unit the attacker of the attack in progress
 */
export function replaceAttacker<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IReplaceAttackerProperties, TContext> = {}) {
    return new ReplaceAttackerSystem<TContext>(propertyFactory);
}
export function reveal<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IRevealProperties, 'interactMode'>, TContext> = {}) {
    return new RevealSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IRevealProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.ViewOnly }
        )
    );
}
export function revealAndChooseOption<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IViewCardWithPerCardButtonsProperties, 'interactMode'>, TContext>) {
    return new RevealSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IRevealProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.PerCardButtons }
        )
    );
}
export function revealAndSelectCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IViewAndSelectCardsProperties, 'interactMode'>, TContext>) {
    return new RevealSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IViewAndSelectCardsProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.SelectCards }
        )
    );
}
export function revealAndDraw<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IRevealAndDrawProperties, 'interactMode'>, TContext> = {}) {
    return new RevealAndDrawSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IRevealAndDrawProperties, 'interactMode'>(
            propertyFactory,
            { interactMode: ViewCardInteractMode.ViewOnly }
        )
    );
}
// export function sacrifice(propertyFactory: PropsFactory<DiscardFromPlayProperties> = {}) {
//     return new DiscardFromPlayAction(propertyFactory, true);
// }
export function takeControlOfUnit<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ITakeControlOfUnitProperties, TContext>) {
    return new TakeControlOfUnitSystem(propertyFactory);
}
// export function triggerAbility(propertyFactory: PropsFactory<TriggerAbilityProperties>) {
//     return new TriggerAbilityAction(propertyFactory);
// }
// export function turnFacedown(propertyFactory: PropsFactory<TurnCardFacedownProperties> = {}) {
//     return new TurnCardFacedownAction(propertyFactory);
// }
// export function gainStatusToken(propertyFactory: PropsFactory<GainStatusTokenProperties> = {}) {
//     return new GainStatusTokenAction(propertyFactory);
// }
// /**
//  * default hideWhenFaceup = true
//  */
// export function placeCardUnderneath(propertyFactory: PropsFactory<PlaceCardUnderneathProperties>) {
//     return new PlaceCardUnderneathAction(propertyFactory);
// }
export function whileSourceInPlayCardEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ICardWhileSourceInPlayLastingEffectProperties, TContext>) {
    return new CardWhileSourceInPlayLastingEffectSystem<TContext>(propertyFactory);
}
export function whenSourceLeavesPlayDelayedCardEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IWhenSourceLeavesPlayDelayedEffectProperties, 'delayedEffectType'>>) {
    return new WhenSourceLeavesPlayDelayedEffectSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IWhenSourceLeavesPlayDelayedEffectProperties, 'delayedEffectType'>(
            propertyFactory,
            { delayedEffectType: DelayedEffectType.Card }
        ));
}

// //////////////
// // PLAYER
// //////////////
export function allCardsForPlayerLastingEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IAllCardsForPlayerLastingEffectProperties, TContext>) {
    return new AllCardsForPlayerLastingEffectSystem<TContext>(propertyFactory);
}

export function discardCardsFromOwnHand<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IDiscardCardsFromHandProperties, 'choosingPlayer'>, TContext>) {
    const wrappedPropertyFactory: PropsFactory<IDiscardCardsFromHandProperties, TContext> = (context: TContext) => {
        const properties = typeof propertyFactory === 'function' ? propertyFactory(context) : propertyFactory;
        return {
            ...properties,
            choosingPlayer: RelativePlayer.Self
        };
    };

    return new DiscardCardsFromHandSystem<TContext>(wrappedPropertyFactory);
}

export function discardCardsFromOpponentsHand<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IDiscardCardsFromHandProperties, 'choosingPlayer'>, TContext>) {
    const wrappedPropertyFactory: PropsFactory<IDiscardCardsFromHandProperties, TContext> = (context: TContext) => {
        const properties = typeof propertyFactory === 'function' ? propertyFactory(context) : propertyFactory;
        return {
            ...properties,
            choosingPlayer: RelativePlayer.Opponent,
        };
    };

    return new DiscardCardsFromHandSystem<TContext>(wrappedPropertyFactory);
}

/**
 * Creates a new instance of a system that discards the entire hand of the target player(s).
 *
 * By default, this system will target the opponent of the player who initiated the ability.
 */
export function discardEntireHand<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDiscardEntireHandSystemProperties, TContext> = {}) {
    return new DiscardEntireHandSystem<TContext>(propertyFactory);
}
// /**
//  * default amount = 1
//  */
// export function chosenReturnToDeck(propertyFactory: PropsFactory<ChosenReturnToDeckProperties> = {}) {
//     return new ChosenReturnToDeckAction(propertyFactory);
// }

/**
 * default cardsToSearch = -1 (whole deck)
 * default selectCardCount = 1 (number of cards to retrieve)
 * default targetMode = TargetMode.UpTo (retrieve 0 up to the selectCardCount)
 * default shuffle = false (set to true if deck should be shuffled after search)
 * default reveal = true (set to false if the cards chosen should not be revealed)
 * default placeOnBottomInRandomOrder = true (place unchosen cards on the bottom of the deck in random order)
 * default cardCondition = always true
 */
export function deckSearch<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ISearchDeckProperties<TContext>, TContext>) {
    return new SearchDeckSystem<TContext>(propertyFactory);
}

/**
 * default amount = 1
 */
// export function discardAtRandom(propertyFactory: PropsFactory<IRandomDiscardProperties> = {}) {
//     return new RandomDiscardSystem(propertyFactory);
// }
// /**
//  * default amount = 1
//  */
// export function discardMatching(propertyFactory: PropsFactory<MatchingDiscardProperties> = {}) {
//     return new MatchingDiscardAction(propertyFactory);
// }
/**
 * default amount = 1
 */
export function draw<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDrawProperties, TContext> = {}) {
    return new DrawSystem<TContext>(propertyFactory);
}

/**
 * default amount = 1
 */
export function drawSpecificCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IDrawSpecificCardProperties, TContext> = {}) {
    return new DrawSpecificCardSystem<TContext>(propertyFactory);
}
export function forThisPhasePlayerEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayerPhaseLastingEffectProperties, TContext>) {
    return new PlayerPhaseLastingEffectSystem<TContext>(propertyFactory);
}
export function readyResources<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IReadyResourcesSystemProperties, TContext>) {
    return new ReadyResourcesSystem<TContext>(propertyFactory);
}
export function playerLastingEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayerLastingEffectProperties>) {
    return new PlayerLastingEffectSystem<TContext>(propertyFactory);
}
export function playMultipleCardsFromDeck<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayMultipleCardsFromDeckProperties<TContext>, TContext>) {
    return new PlayMultipleCardsFromDeckSystem<TContext>(propertyFactory);
}
export function playMultipleCardsFromDiscard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayMultipleCardsFromDiscardProperties<TContext>, TContext>) {
    return new PlayMultipleCardsFromDiscardSystem<TContext>(propertyFactory);
}
export function playMultipleCardsFromHand<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IPlayMultipleCardsFromHandProperties<TContext>, TContext>) {
    return new PlayMultipleCardsFromHandSystem<TContext>(propertyFactory);
}
export function delayedPlayerEffect<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<Omit<IDelayedEffectProperties, 'delayedEffectType'>>) {
    return new DelayedEffectSystem<TContext>(
        GameSystem.appendToPropertiesOrPropertyFactory<IDelayedEffectProperties, 'delayedEffectType'>(
            propertyFactory,
            { delayedEffectType: DelayedEffectType.Player }
        ));
}
export function loseGame<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ILoseGameProperties, TContext>) {
    return new LoseGameSystem<TContext>(propertyFactory);
}
export function winGame<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IWinGameProperties, TContext>) {
    return new WinGameSystem<TContext>(propertyFactory);
}
export function takeControlOfResource<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ITakeControlOfResourceProperties, TContext> = {}) {
    return new TakeControlOfResourceSystem(propertyFactory);
}

export function takeControlOfCreditToken<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ITakeControlOfCreditTokenProperties, TContext>) {
    return new TakeControlOfCreditTokenSystem(propertyFactory);
}

// //////////////
// // GENERIC
// //////////////
export function handler<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IExecuteHandlerSystemProperties, TContext>) {
    return new ExecuteHandlerSystem<TContext>(propertyFactory);
}
export function noAction<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<INoActionSystemProperties, TContext> = {}) {
    return new NoActionSystem<TContext>(propertyFactory);
}
export function replacementEffect<TContext extends TriggeredAbilityContext = TriggeredAbilityContext>(propertyFactory: PropsFactory<IReplacementEffectSystemProperties<TContext>, TContext>) {
    return new ReplacementEffectSystem<TContext>(propertyFactory);
}

// //////////////
// // META
// //////////////
// export function cardMenu(propertyFactory: PropsFactory<CardMenuProperties>) {
//     return new CardMenuAction(propertyFactory);
// }
// export function chooseAction(propertyFactory: PropsFactory<ChooseActionProperties>) {
//     return new ChooseGameAction(propertyFactory);
// } // choices, activePromptTitle = 'Select one'
// TODO: remove the return type from all of these
export function conditional<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IConditionalSystemProperties<TContext>, TContext>) {
    return new ConditionalSystem<TContext>(propertyFactory);
}
export function optional<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IOptionalSystemProperties<TContext>, TContext>) {
    return new OptionalSystem<TContext>(propertyFactory);
}
export function randomSelection<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IRandomSelectionSystemProperties<TContext>, TContext>) {
    return new RandomSelectionSystem<TContext>(propertyFactory);
}
// export function onAffinity(propertyFactory: PropsFactory<AffinityActionProperties>) {
//     return new AffinityAction(propertyFactory);
// }
// export function ifAble(propertyFactory: PropsFactory<IfAbleActionProperties>) {
//     return new IfAbleAction(propertyFactory);
// }
// export function joint(gameActions[]) {
//     return new JointGameAction(gameActions);
// } // takes an array of gameActions, not a propertyFactory
// export function multiple(gameActions[]) {
//     return new MultipleGameAction(gameActions);
// } // takes an array of gameActions, not a propertyFactory
// export function multipleContext(propertyFactory: PropsFactory<MultipleContextActionProperties>) {
//     return new MultipleContextGameAction(propertyFactory);
// }
// export function menuPrompt(propertyFactory: PropsFactory<MenuPromptProperties>) {
//     return new MenuPromptAction(propertyFactory);
// }
export function selectCard<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ISelectCardProperties<TContext>, TContext>) {
    return new SelectCardSystem<TContext>(propertyFactory);
}
export function selectPlayer<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ISelectPlayerProperties<TContext>, TContext>) {
    return new SelectPlayerSystem<TContext>(propertyFactory);
}
export function chooseNumber<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IChooseNumberProperties<TContext>, TContext>) {
    return new ChooseNumberSystem<TContext>(propertyFactory);
}
export function selectChoice<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ISelectChoiceProperties<TContext>, TContext>) {
    return new SelectChoiceSystem<TContext>(propertyFactory);
}
// export function selectToken(propertyFactory: PropsFactory<SelectTokenProperties>) {
//     return new SelectTokenAction(propertyFactory);
// }
export function sequential<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ISequentialSystemProperties<TContext> | GameSystem<TContext>[], TContext>) {
    const makeProps = (props: ISequentialSystemProperties<TContext> | GameSystem<TContext>[]) => (!Array.isArray(props) ? props : { gameSystems: props });
    return new SequentialSystem<TContext>(typeof propertyFactory !== 'function' ? makeProps(propertyFactory) : (context: TContext) => makeProps(propertyFactory(context)));
}
export function simultaneous<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<ISimultaneousSystemProperties<TContext> | GameSystem<TContext>[], TContext>) {
    const makeProps = (props: ISimultaneousSystemProperties<TContext> | GameSystem<TContext>[]) => (!Array.isArray(props) ? props : { gameSystems: props });
    return new SimultaneousSystem<TContext>(typeof propertyFactory !== 'function' ? makeProps(propertyFactory) : (context: TContext) => makeProps(propertyFactory(context)));
}

export function shuffleDeck<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IShuffleDeckProperties, TContext> = {}) {
    return new ShuffleDeckSystem<TContext>(propertyFactory);
}
export function useWhenDefeatedAbility<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IUseWhenDefeatedProperties, TContext> = {}) {
    return new UseWhenDefeatedSystem<TContext>(propertyFactory);
}
export function useWhenPlayedAbility<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IUseWhenPlayedProperties, TContext> = {}) {
    return new UseWhenPlayedSystem<TContext>(propertyFactory);
}
export function useOnAttackAbility<TContext extends AbilityContext = AbilityContext>(propertyFactory: PropsFactory<IUseOnAttackProperties, TContext> = {}) {
    return new UseOnAttackSystem<TContext>(propertyFactory);
}
