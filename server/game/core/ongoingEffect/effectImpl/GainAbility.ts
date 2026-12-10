import type { IAbilityPropsWithType } from '../../../Interfaces';
import type { InPlayCard } from '../../card/baseClasses/InPlayCard';
import type { Card } from '../../card/Card';
import type { FormatMessage } from '../../chat/GameChat';
import { AbilityType } from '../../Constants';
import type { Game } from '../../Game';
import type { IGameObjectBaseState } from '../../GameObjectBase';
import { Contract } from '../../utils/Contract';
import { OngoingEffectValueWrapperBase } from './OngoingEffectValueWrapper';
import { describeGainedAbility, gainedAbilityTriggerLabel } from './GainAbilityDescription';
import { registerState, stateRef, stateValue, statePrimitive, type GameObjectId } from '../../GameObjectUtils';

export interface IGainAbilityState extends IGameObjectBaseState {
    abilityIdentifier: string;
    abilityUuidByTargetCard: Map<string, string>;
    gainAbilitySource: GameObjectId<Card>;
    source: GameObjectId<Card>;
}

@registerState()
export class GainAbility extends OngoingEffectValueWrapperBase<IAbilityPropsWithType> {
    public readonly abilityType: AbilityType;
    public readonly properties: IAbilityPropsWithType;

    @stateRef() private accessor _gainAbilitySource: Card | null = null;
    @stateRef() private accessor _source: Card | null = null;
    @statePrimitive() private accessor _abilityIdentifier = '';
    @stateValue() private accessor _abilityUuidByTargetCard = new Map<string, string>();

    public get gainAbilitySource() {
        return this._gainAbilitySource;
    }

    private get source() {
        return this._source;
    }

    private static abilityDescription?(props: IAbilityPropsWithType): string {
        // Only triggered abilities with a recognized trigger produce a fallback description here;
        // the quoted "Trigger: title" text is shared with the attached-unit effect titles.
        if (props.type === AbilityType.Triggered && gainedAbilityTriggerLabel(props)) {
            return `“${describeGainedAbility(props)}”`;
        }
        return undefined;
    }

    public constructor(game: Game, gainedAbilityProps: IAbilityPropsWithType) {
        const abilityDescription = GainAbility.abilityDescription(gainedAbilityProps);
        let effectDescription: FormatMessage | undefined;
        if (abilityDescription) {
            effectDescription = {
                format: 'give {0}',
                args: [abilityDescription]
            };
        }

        super(game, Object.assign(gainedAbilityProps, { printedAbility: false }), effectDescription);

        this.abilityType = gainedAbilityProps.type;
    }

    public override setContext(context) {
        Contract.assertNotNullLike(context.source);

        if (context.ongoingEffect?.abilityIdentifier) {
            this._abilityIdentifier = `gained_from_${context.ongoingEffect.abilityIdentifier}`;
        } else if (context.ongoingEffect?.isLastingEffect) {
            // TODO: currently all gained ability identifiers are the same, find a way to make these unique in case a card gains two
            this._abilityIdentifier = 'gained_from_lasting_effect';
        } else if (!this._abilityIdentifier) {
            Contract.fail('GainAbility.setContext() called without a valid context');
        }

        super.setContext(context);

        this._source = this.context.source;
        this._gainAbilitySource = this.source;
    }

    public override apply(target: InPlayCard) {
        Contract.assertNotNullLike(this.gainAbilitySource, 'gainAbility.apply() called before gainAbility.setContext()');
        Contract.assertDoesNotHaveKey(this._abilityUuidByTargetCard, target.uuid, `Attempting to apply gain ability effect '${this._abilityIdentifier}' to card ${target.internalName} twice`);

        const properties = Object.assign(this.getValue(), { gainAbilitySource: this.gainAbilitySource, abilityIdentifier: this._abilityIdentifier });

        let gainedAbilityUuid: string;
        switch (properties.type) {
            case AbilityType.Action:
                gainedAbilityUuid = target.addGainedActionAbility(properties);
                break;

            case AbilityType.Constant:
                gainedAbilityUuid = target.addGainedConstantAbility(properties);
                break;

            case AbilityType.Triggered:
                gainedAbilityUuid = target.addGainedTriggeredAbility(properties);
                break;

            case AbilityType.ReplacementEffect:
                gainedAbilityUuid = target.addGainedReplacementEffectAbility(properties);
                break;

            case AbilityType.DamageModification:
                gainedAbilityUuid = target.addGainedDamageModificationAbility(properties);
                break;

            default:
                Contract.fail(`Unknown ability type: ${this.abilityType}`);
        }

        this._abilityUuidByTargetCard.set(target.uuid, gainedAbilityUuid);
    }

    public override unapply(target: InPlayCard) {
        Contract.assertMapHasKey(this._abilityUuidByTargetCard, target.uuid, `Attempting to unapply gain ability effect "${this._abilityIdentifier}" from card ${target.internalName} but it is not applied`);

        switch (this.abilityType) {
            case AbilityType.Action:
                target.removeGainedActionAbility(this._abilityUuidByTargetCard.get(target.uuid));
                break;

            case AbilityType.Constant:
                target.removeGainedConstantAbility(this._abilityUuidByTargetCard.get(target.uuid));
                break;

            case AbilityType.Triggered:
                target.removeGainedTriggeredAbility(this._abilityUuidByTargetCard.get(target.uuid));
                break;

            case AbilityType.ReplacementEffect:
                target.removeGainedReplacementEffectAbility(this._abilityUuidByTargetCard.get(target.uuid));
                break;

            case AbilityType.DamageModification:
                target.removeGainedDamageModificationAbility(this._abilityUuidByTargetCard.get(target.uuid));
                break;

            default:
                Contract.fail(`Unknown ability type: ${this.abilityType}`);
        }

        this._abilityUuidByTargetCard.delete(target.uuid);
    }

    /**
     * Clears the uses counted against the granted ability's limit. Every copy of the ability this effect grants shares
     * one limit, built once when the source card's abilities were set up, so it is cleared when the source leaves play:
     * a card that leaves play and returns is a new object whose abilities have not been used (`SWU 8.5.4`).
     */
    public resetGrantedAbilityLimit(): void {
        const properties = this.getValue();
        if ('limit' in properties) {
            properties.limit?.reset();
        }
    }

    public override isGainAbility(): this is GainAbility {
        return true;
    }
}
