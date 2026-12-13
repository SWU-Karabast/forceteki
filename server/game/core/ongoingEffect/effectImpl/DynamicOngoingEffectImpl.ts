import type { AbilityContext } from '../../ability/AbilityContext';
import type { EffectName } from '../../Constants';
import type { Game } from '../../Game';
import { GameObject } from '../../GameObject';
import { registerState, stateRefMap } from '../../GameObjectUtils';
import { OngoingEffectValueWrapper, OngoingEffectValueWrapperBase } from './OngoingEffectValueWrapper';
import { StaticOngoingEffectImplBase } from './StaticOngoingEffectImpl';

// LKI migration, temporary: a dynamic effect's calculation gets its target as the live Card: engine callbacks
// hand out cards until D-40's present switch.
// The present switch passes a current view for a card target, at recalculateValue (long-term-project-docs/lki-migration-guide.md, "Coming next").
// Final form, roughly: `export type CalculateOngoingEffect<TValue> = (target: ICurrentCardProperties | Player, context: AbilityContext, game: Game) => TValue;` (the value wrapper's alike), `recalculateValue` passing a card target as `viewOf(target)`.
export type CalculateOngoingEffect<TValue> = (target: any, context: AbilityContext, game: Game) => TValue;
export type CalculateOngoingEffectValueWrapper<TValue> = (target: any, context: AbilityContext, game: Game) => TValue | OngoingEffectValueWrapperBase<TValue>;

// TODO: eventually this will subclass OngoingEffectImpl directly
@registerState()
export default class DynamicOngoingEffectImpl<TValue> extends StaticOngoingEffectImplBase<TValue> {
    private readonly calculate: CalculateOngoingEffectValueWrapper<TValue>;

    @stateRefMap()
    private accessor values = new Map<string, OngoingEffectValueWrapperBase<TValue>>();

    public constructor(game: Game,
        type: EffectName,
        calculate: CalculateOngoingEffectValueWrapper<TValue>
    ) {
        super(game, type, null);
        this.calculate = calculate;
    }

    public override apply(effect, target) {
        super.apply(effect, target);

        this.recalculate(target);
    }

    public override recalculate(target) {
        const oldValue = this.getValue(target);
        const newValue = this.recalculateValue(target, this.context);

        if (this.compareValues(oldValue, newValue.getValue())) {
            this.setValue(target, newValue);
            return true;
        }

        return false;
    }

    public override getValue(target) {
        return this.values.get(target.uuid)?.getValue();
    }

    private setValue(target: GameObject, value: OngoingEffectValueWrapperBase<TValue>) {
        this.values.get(target.uuid)?.unapply(target);
        this.values.set(target.uuid, value);
        value.apply(target);
        return value.getValue();
    }

    private recalculateValue(target, context: AbilityContext): OngoingEffectValueWrapperBase<TValue> {
        const value = this.calculate(target, context, this.game);

        if (value instanceof OngoingEffectValueWrapperBase) {
            return value;
        }

        return new OngoingEffectValueWrapper<TValue>(this.game, value);
    }

    private compareValues(oldValue: TValue, newValue: TValue) {
        // TODO: these comparison methods are really inefficient, consider a more explicit comparison implementation
        if (typeof oldValue === 'function' && typeof newValue === 'function') {
            return oldValue.toString() !== newValue.toString();
        }

        if (
            (Array.isArray(oldValue) && Array.isArray(newValue)) ||
            (typeof oldValue === 'object' && typeof newValue === 'object')
        ) {
            // Define a replacer function to handle complex objects that contain references to GameObjects.
            // Because each GameObject has a reference to the game instance and the game instance has a reference
            // to all GameObjects, we need to break the circular reference to be able to serialize the object and
            // we do so by replacing the GameObject with its uuid.
            const replacer = (key: string, value: any) => {
                if (value instanceof GameObject) {
                    return value.uuid;
                }
                return value;
            };

            return JSON.stringify(oldValue, replacer) !== JSON.stringify(newValue, replacer);
        }

        return oldValue !== newValue;
    }
}

module.exports = DynamicOngoingEffectImpl;

