import type { Card } from '../card/Card';
import type { IBaseCard } from '../card/BaseCard';
import type { ICardReference } from './CardRef';
import { CardRef } from './CardRef';
import type {
    ICurrentBaseProperties,
    ICurrentCardProperties,
    ICurrentRefProperties,
    ILastKnownBaseProperties,
    ILastKnownCardProperties
} from './CardPropertiesInterfaces';
import { CurrentFromCard } from './CurrentFromCard';
import { CurrentOfFormerCopy } from './CurrentOfFormerCopy';
import { LastKnownFromCard } from './LastKnownFromCard';
import { LastKnownFromRecord } from './LastKnownFromRecord';
import type { LkiRegistry } from './LkiRegistry';
import { Contract } from '../utils/Contract';

/**
 * The card-facing view of game state.
 *
 * Deliberately has **no** way to reach a live {@link Card}. Card implementations receive one of
 * these at setup and use it to exchange references for properties; the `deref` capability lives on
 * {@link ICardStateInternal}, which is not re-exported to card modules (D-28).
 *
 * Which implementation a card receives depends on whether it has opted in to last known
 * information (`Card.usesLkiRegistry`); see {@link ICardStateInternal.forCard}.
 */
export interface ICardStateGetter {

    /**
     * Returns the last-known view of the card named by `ref`: its characteristics as of the moment that
     * reference represents. The default way to read a card.
     *
     * For a card that has opted in, the characteristics come from the record written when the card left
     * play during the current action, and from the live card otherwise. Call sites do not need to know
     * which applies, and should not branch on it. A card that has not opted in always reads live state,
     * exactly as reading the card directly would.
     *
     * The view holds characteristics only. Where the card is now, and whether it is in play, attached,
     * attacking or defending, is asked of {@link getCurrentProperties} (D-37).
     *
     * LKI migration, temporary: a live {@link Card} is accepted while card code can still hold one. The
     * card overloads go once no channel hands card code a card (D-40): selectors, zone queries and engine
     * callbacks hand out current views, and contexts, events, attacks and watchers hold references. That
     * waits neither for phase 4 nor for the codemod's deletion. The parameter then narrows to
     * {@link ICardReference}; a base's reference keeps its base view through the generic signature D-40 adds
     * when it types the base. See "Coming next" in long-term-project-docs/lki-migration-guide.md.
     * Final form, roughly: `getLastKnownProperties<TRef extends ICardReference>(ref: TRef): TRef extends IBaseReference ? ILastKnownBaseProperties : ILastKnownCardProperties;`, the only signature.
     *
     * The reference overload comes first, so that an untyped argument (an `any` event's card) gets the
     * general view.
     */
    getLastKnownProperties(ref: ICardReference): ILastKnownCardProperties;

    /** As above, for a base, which is never anything else: its view has a base's members without narrowing. */
    getLastKnownProperties(base: IBaseCard): ILastKnownBaseProperties;

    // LKI migration, temporary: a separate overload for a live Card, with unified-signatures disabled: merged into the
    // reference overload, it would sit either before the base overload, which a base would then never reach, or after
    // it, where an untyped argument would reach the base overload first.
    // It goes with the other card overloads, once no channel hands card code a Card (D-40; long-term-project-docs/lki-migration-guide.md, "Coming next").
    // Final form: deleted at C12, with the directive below; the generic `getLastKnownProperties<TRef extends ICardReference>(ref: TRef)` takes its place.
    // eslint-disable-next-line @typescript-eslint/unified-signatures
    getLastKnownProperties(refOrCard: ICardReference | Card): ILastKnownCardProperties;

    /**
     * Returns the current view of the copy the reference names: the card as it is right now, never last
     * known information.
     *
     * The copy may no longer exist: the card has since re-entered play or moved into a hidden zone, which
     * makes it a new copy (SWU 8.5.4). So the view answers presence (whether the copy is in play, attached
     * or a resource, where it is, and whether it is in an attack), which a copy that no longer exists
     * answers as a copy that is nowhere. Everything else needs {@link ICurrentRefProperties.isSameCopy}
     * first, which narrows to the full current view.
     *
     * Declared before the `Card` overload so that an untyped argument (an `any` event's `cardRef`) gets
     * this view, which does not assume that the copy still exists.
     */
    getCurrentProperties(ref: ICardReference): ICurrentRefProperties;

    /** As below, for a base, which is never anything else: its view has a base's members without narrowing. */
    getCurrentProperties(base: IBaseCard): ICurrentBaseProperties;

    /**
     * Returns the current view of the card: the card as it is right now, never last known information.
     * Ignores records entirely. A card is always its own current copy, so this is the full view without
     * asking.
     *
     * LKI migration, temporary: a live {@link Card} is accepted while card code can still hold one. This
     * overload goes with the other card overloads once no channel hands card code a card (D-40): the
     * switch (D-38) and the present switch hand out current views, and the flip makes contexts, events,
     * attacks and watchers hold references. It does not wait for phase 4; see "Coming next" in
     * long-term-project-docs/lki-migration-guide.md.
     * Final form: deleted at C12; `getCurrentProperties<TRef extends ICardReference>(ref: TRef): TRef extends IBaseReference ? ICurrentBaseProperties : ICurrentRefProperties;` takes its place.
     */
    getCurrentProperties(card: Card): ICurrentCardProperties;

    /**
     * Returns the canonical reference for a card's current identity.
     *
     * Useful when an ability needs to remember *which* card it acted on across steps: references
     * compare by identity, so a card that left play and returned is correctly treated as a
     * different one (`SWU 8.5.4`). Available to every card, whether or not it has opted in.
     *
     * LKI migration, temporary: takes a live {@link Card}, which card code still holds. Until D-40's flip,
     * never compare its result with a card a context, event, attack or watcher hands card code: it is a
     * reference and they are still cards, so `===` is always false. From the flip it asserts it gets a card,
     * since a reference passed here would build a key no card has; it moves to {@link ICardStateInternal}
     * with the card overloads, once no channel hands card code a card (D-40). See "Coming next" in
     * long-term-project-docs/lki-migration-guide.md.
     * Final form, roughly: `getIdentity(card: Card): ICardReference;` on `ICardStateInternal` only, from C12.
     */
    getIdentity(card: Card): ICardReference;
}

/** Adds engine-only capabilities that card implementations must not have. */
export interface ICardStateInternal extends ICardStateGetter {

    /**
     * Resolves a reference to the live card, or `null` if it no longer names the card's current
     * identity.
     */
    deref(ref: ICardReference): Card | null;

    /**
     * Returns the getter that `card`'s ability setup should receive.
     *
     * A card that has opted in to last known information (`Card.usesLkiRegistry`) receives the
     * registry-backed getter. Every other card receives a live-only getter, which is what makes it
     * safe to rewrite a card's reads to go through the getter before that card is migrated.
     *
     * Pass the card whose *ability code* is being set up. When one card runs another's setup
     * (Clone, or copying a triggered ability), that is the card the code was written for, not the
     * card that is receiving the abilities.
     */
    forCard(card: Card): ICardStateGetter;
}

function toRef(registry: LkiRegistry, refOrCard: ICardReference | Card): CardRef {
    Contract.assertNotNullLike(
        refOrCard,
        'No card or reference supplied. If this came from `event.cardRef`, that event never had ' +
        'last known information captured — see LastKnownInformation.addDepartureRecordToEvent.'
    );

    return registry.refOf(refOrCard);
}

/**
 * The current view of a card, for engine code that hands a card to card code as a view, as a selector does
 * its candidates (D-38). The view `getCurrentProperties(card)` returns, from either getter: a card is always
 * its own current copy, and the current view never reads a record.
 */
export function viewOf(card: Card): ICurrentCardProperties {
    return new CurrentFromCard(card.game.lkiRegistry.getIdentity(card), card);
}

/**
 * The card an engine query is asked about, for the queries that take a card or a reference to one: the
 * state watchers' and `canAttach`. They answer about the card as it is now, and the watchers key what they
 * track by card and in-play id, which name no earlier copy, so a reference must name the card's current
 * copy and one to an earlier copy fails.
 *
 * LKI migration, temporary: D-40's inputs step has these queries accept a view and a former copy's reference
 * as well, following the card, and the step after D-40's flip keys the watchers by identity, which lets them
 * answer about an earlier copy too; then this function goes. See "Coming next" in
 * long-term-project-docs/lki-migration-guide.md.
 * Final form: deleted at C9; the queries take `Card | ICardReference | ICardView`, the watchers matching it by identity and `canAttach` following the card.
 *
 * The caller names the kind of card it expects, which a reference does not carry.
 */
export function currentCardOf<TCard extends Card>(cardOrRef: TCard | ICardReference): TCard {
    if (!(cardOrRef instanceof CardRef)) {
        return cardOrRef as TCard;
    }

    Contract.assertTrue(
        cardOrRef.isCurrent,
        () => `${cardOrRef} names an earlier copy of the card, which this query has no record of. Ask it about ` +
          'the card\'s current copy.'
    );
    return cardOrRef.getCardForEngine() as TCard;
}

/**
 * The getter handed to cards that have not opted in to last known information.
 *
 * Every read comes from the live card, exactly as reading the card directly would, so routing a
 * card's reads through the getter changes nothing about what it sees: records and identity are
 * ignored, and a reference to a card's earlier identity reads the card as it is now rather than
 * failing. That is what allows every card's reads to be rewritten to go through the getter ahead of
 * the card being migrated (LKI migration, phase 3).
 *
 * LKI migration, temporary: removed together with `Card.usesLkiRegistry` once every card has opted in
 * (phase 4); see "Coming next" in long-term-project-docs/lki-migration-guide.md.
 * Final form: deleted at phase 4's end, with `Card.usesLkiRegistry`; every card then gets the registry-backed `CardStateGetter`.
 */
export class LiveOnlyCardStateGetter implements ICardStateGetter {
    public constructor(private readonly getRegistry: () => LkiRegistry) {}

    public getLastKnownProperties(ref: ICardReference): ILastKnownCardProperties;
    public getLastKnownProperties(base: IBaseCard): ILastKnownBaseProperties;
    // eslint-disable-next-line @typescript-eslint/unified-signatures -- LKI migration, temporary: see ICardStateGetter
    public getLastKnownProperties(refOrCard: ICardReference | Card): ILastKnownCardProperties;
    public getLastKnownProperties(refOrCard: ICardReference | Card): ILastKnownCardProperties {
        const ref = this.currentIdentityOf(refOrCard);
        return new LastKnownFromCard(ref, ref.getCardForEngine());
    }

    public getCurrentProperties(ref: ICardReference): ICurrentRefProperties;
    public getCurrentProperties(base: IBaseCard): ICurrentBaseProperties;
    public getCurrentProperties(card: Card): ICurrentCardProperties;
    public getCurrentProperties(refOrCard: ICardReference | Card): ICurrentCardProperties {
        // Always the full view, so `isSameCopy()` answers true, as reading the card would.
        const ref = this.currentIdentityOf(refOrCard);
        return new CurrentFromCard(ref, ref.getCardForEngine());
    }

    public getIdentity(card: Card): ICardReference {
        return this.getRegistry().getIdentity(card);
    }

    /**
     * The card's current identity, whichever identity the caller named: the views describe the card as
     * it is now, so they name the identity it has now.
     */
    private currentIdentityOf(refOrCard: ICardReference | Card): CardRef {
        const registry = this.getRegistry();
        return registry.getIdentity(toRef(registry, refOrCard).getCardForEngine());
    }
}

/**
 * The getter for cards that have opted in to last known information, over the registry's records.
 *
 * Resolves the registry lazily through the game rather than holding it, because a card's setup runs
 * once at construction while the registry belongs to the current game state.
 */
export class CardStateGetter implements ICardStateInternal {
    private readonly liveOnly: ICardStateGetter;

    public constructor(private readonly getRegistry: () => LkiRegistry) {
        this.liveOnly = new LiveOnlyCardStateGetter(getRegistry);
    }

    public forCard(card: Card): ICardStateGetter {
        return card.usesLkiRegistry ? this : this.liveOnly;
    }

    /**
     * The record if the identity left play during the current action, otherwise the card as it is now
     * (D-37).
     */
    public getLastKnownProperties(ref: ICardReference): ILastKnownCardProperties;
    public getLastKnownProperties(base: IBaseCard): ILastKnownBaseProperties;
    // eslint-disable-next-line @typescript-eslint/unified-signatures -- LKI migration, temporary: see ICardStateGetter
    public getLastKnownProperties(refOrCard: ICardReference | Card): ILastKnownCardProperties;
    public getLastKnownProperties(refOrCard: ICardReference | Card): ILastKnownCardProperties {
        const registry = this.getRegistry();
        const ref = toRef(registry, refOrCard);

        const record = registry.recordFor(ref);
        if (record) {
            return new LastKnownFromRecord(ref, record);
        }

        Contract.assertTrue(
            ref.isCurrent,
            `${ref} names an identity that no longer exists and has no record, so nothing can be ` +
            'read from it. Long-lived holders must store the values they need rather than a reference.'
        );

        return new LastKnownFromCard(ref, ref.getCardForEngine());
    }

    public getCurrentProperties(ref: ICardReference): ICurrentRefProperties;
    public getCurrentProperties(base: IBaseCard): ICurrentBaseProperties;
    public getCurrentProperties(card: Card): ICurrentCardProperties;
    public getCurrentProperties(refOrCard: ICardReference | Card): ICurrentRefProperties {
        const ref = toRef(this.getRegistry(), refOrCard);
        return ref.isCurrent ? new CurrentFromCard(ref, ref.getCardForEngine()) : new CurrentOfFormerCopy(ref);
    }

    public deref(ref: ICardReference): Card | null {
        const engineRef = CardRef.fromCardReference(ref);
        return engineRef.isCurrent ? engineRef.getCardForEngine() : null;
    }

    public getIdentity(card: Card): ICardReference {
        return this.getRegistry().getIdentity(card);
    }
}
