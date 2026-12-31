import type { Card } from '../card/Card';
import { Contract } from '../utils/Contract';
import { AbilityContext, type IAbilityContextProperties } from './AbilityContext';
import type { TriggeredAbilityBase } from './TriggeredAbility';

export interface ITriggeredAbilityContextProperties extends IAbilityContextProperties {
    // TODO: rename this to "triggeringEvent"
    event: any;
    overrideTitle?: string;

    /**
     * True if this ability was manually activated by a game system (e.g., UseWhenDefeatedSystem)
     * rather than being naturally triggered by a game event through the normal event handler flow.
     */
    retriggeredByAbility?: boolean;
}

export class TriggeredAbilityContext<TSource extends Card = Card> extends AbilityContext<TSource> {
    // LKI migration, temporary: the triggering event is untyped, and its card fields hold live Cards: D-28 left events
    // untyped, and events carry cards until D-40's flip.
    // D-40 types it as the card-facing event, whose card fields the flip makes references (long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form, roughly: `public readonly event: ICardFacingEvent;`.
    public readonly event: any;
    public declare readonly ability: TriggeredAbilityBase;
    public readonly retriggeredByAbility: boolean;

    private _overrideTitle: string = null;

    public get overrideTitle(): string | null {
        return this._overrideTitle;
    }

    public constructor(properties: ITriggeredAbilityContextProperties) {
        super(properties);
        this.event = properties.event;
        this._overrideTitle = properties.overrideTitle;
        this.retriggeredByAbility = properties.retriggeredByAbility || false;
    }

    public setOverrideTitle(title: string) {
        Contract.assertIsNullLike(this._overrideTitle, () => `Override title has already been set to ${this._overrideTitle}`);
        this._overrideTitle = title;
    }

    public override isTriggered(): this is TriggeredAbilityContext<TSource> {
        return true;
    }

    public override createCopy(newProps: unknown) {
        return new TriggeredAbilityContext<TSource>(Object.assign(this.getProps(), newProps));
    }

    public override getProps() {
        return Object.assign(super.getProps(), { event: this.event, overrideTitle: this.overrideTitle, retriggeredByAbility: this.retriggeredByAbility });
    }

    public cancel() {
        this.event.cancel();
    }
}
