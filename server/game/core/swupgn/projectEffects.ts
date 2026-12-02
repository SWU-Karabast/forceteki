import type { Attrs, AttrValue, Audience, Entity, Seat } from '@swupgn/format';
import type { AbilityLimit } from '../ability/AbilityLimit';
import { PerGameAbilityLimit, PerPlayerPerGameAbilityLimitBase, RepeatableAbilityLimit } from '../ability/AbilityLimit';
import type { Card } from '../card/Card';
import { Duration, EffectName } from '../Constants';
import type { Game } from '../Game';
import type { OngoingEffect } from '../ongoingEffect/OngoingEffect';
import type { Player } from '../Player';
import { Contract } from '../utils/Contract';
import type { SeatOf } from './projectCards';
import { seatAmong } from './projectCards';
import type { SwuPgnWriterState } from './SwuPgnWriterState';

/** The registry's `duration` for each engine duration; `Persistent` reaches here only for a lasting effect. */
const durationNameOf: Record<Duration, string> = {
    [Duration.Custom]: 'until',
    [Duration.Persistent]: 'game',
    [Duration.UntilEndOfAttack]: 'attack',
    [Duration.UntilEndOfPhase]: 'phase',
    [Duration.UntilEndOfRound]: 'round',
    [Duration.WhileSourceInPlay]: 'whileSourceInPlay',
};

/** The entity id of a card that has an entity on this board, undefined otherwise. */
export type CardEntityId = (card: Card) => number | undefined;

/** The tracked audience of a card's identity now. */
export type CardAudienceOf = (card: Card) => Audience;

/**
 * One entity per lasting or delayed effect while it lasts (W-31), keyed by `state.effectKey`.
 * Constant abilities' effects are card state, not entities. A target with no entity is left out of `targets`.
 * `sources`, when given, gets each entity's source card.
 */
export function projectEffects(
    game: Game,
    state: SwuPgnWriterState,
    seatOf: SeatOf,
    cardEntityId: CardEntityId,
    cardAudienceOf: CardAudienceOf,
    sources: Set<Card> | null = null
): Record<string, Entity> {
    const entities: Record<string, Entity> = {};
    for (const effect of game.ongoingEffectEngine.effects) {
        if (isRecorded(effect) && effect.source.isCard()) {
            sources?.add(effect.source);
            const key = state.effectKey(effect.uuid);
            // the audience is the source's (W-31): it widens when more seats come to know the source, and never narrows
            state.widen(key, cardAudienceOf(effect.source));
            const id = state.entityIdFor(key);
            entities[String(id)] = projectEffect(effect, effect.source, key, seatOf, state, cardEntityId);
        }
    }
    return entities;
}

const wordsByType = new Map<string, string>();

/**
 * What the effect does, in words (W-31): the engine's name for the kind of effect, such as `cannot attack` or
 * `modify stats`. It names no card (W-70).
 */
function wordsOf(effect: OngoingEffect): string {
    const type: string = effect.impl.type;
    let words = wordsByType.get(type);
    if (words === undefined) {
        words = type.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
        wordsByType.set(type, words);
    }
    return words;
}

function isRecorded(effect: OngoingEffect): boolean {
    if (!effect.isEffectActive()) {
        return false;
    }
    return isDelayed(effect) || effect.duration !== Duration.Persistent || effect.ongoingEffect.isLastingEffect === true;
}

function isDelayed(effect: OngoingEffect): boolean {
    return effect.impl.type === EffectName.DelayedEffect;
}

function seatOrFail(seatOf: SeatOf, player: Player): Seat {
    const seat = seatOf(player);
    Contract.assertNotNullLike(seat, `SWU-PGN: player ${player.name} has no seat`);
    return seat;
}

function projectEffect(effect: OngoingEffect, source: Card, key: string, seatOf: SeatOf, state: SwuPgnWriterState, cardEntityId: CardEntityId): Entity {
    const to: Audience = state.isKnownToAll(key) ? 'all' : state.audienceOf(key);

    const a: Attrs = { kind: 'effect' };
    const src = cardEntityId(source);
    if (src !== undefined) {
        a.src = src;
    }
    a.targets = targetsOf(effect, seatOf, cardEntityId);
    a.duration = durationOf(effect);
    a.text = wordsOf(effect);
    return { owner: seatOrFail(seatOf, source.controller), to, a };
}

function targetsOf(effect: OngoingEffect, seatOf: SeatOf, cardEntityId: CardEntityId): AttrValue[] {
    const targets: AttrValue[] = [];
    for (const target of effect.targets) {
        if (target.isCard()) {
            const id = cardEntityId(target);
            if (id !== undefined) {
                targets.push(id);
            }
        } else if (target.isPlayer()) {
            targets.push(`p${seatOrFail(seatOf, target)}`);
        }
    }
    return targets;
}

function durationOf(effect: OngoingEffect): string {
    if (isDelayed(effect)) {
        return 'delayed';
    }
    const name = effect.duration == null ? undefined : durationNameOf[effect.duration];
    Contract.assertNotNullLike(name, `SWU-PGN: no registry duration for effect duration '${effect.duration}' (${effect.source.internalName})`);
    return name;
}

/**
 * The card's `abilityUses`: one entry per limited action or triggered ability used at least once this phase,
 * round or game, by the seat that used it; undefined when there is none, so the attribute is deleted (W-32).
 *
 * The abilities are read unfiltered (`getAllAbilitiesForRecording`): blanking hides an ability but does not reset
 * its uses. A `PerGameAbilityLimit` counts for the card whoever used it, so its count goes to the card's controller.
 * A gained ability whose grant has ended is no longer on the card, so its held uses are not listed.
 */
export function abilityUsesOf(card: Card, players: readonly Player[]): AttrValue[] | undefined {
    const uses: AttrValue[] = [];
    // an ability listed twice is skipped by `listed`, as is a second ability with the same identifier
    const abilities = card.getAllAbilitiesForRecording();
    for (const player of players) {
        const seat = seatAmong(players, player);
        if (seat === null) {
            continue;
        }
        const listed = new Set<string>();
        for (const ability of abilities) {
            const limit = ability.captureLimit();
            if (limit == null || (limit instanceof PerGameAbilityLimit && card.controller !== player)) {
                continue;
            }
            const recorded = limitRecordOf(limit, player);
            if (!recorded || recorded.count <= 0 || listed.has(ability.abilityIdentifier)) {
                continue;
            }
            listed.add(ability.abilityIdentifier);
            uses.push({ ability: ability.abilityIdentifier, seat, count: recorded.count, per: recorded.per, max: recorded.max });
        }
    }
    return uses.length > 0 ? uses : undefined;
}

/**
 * A limit's uses by `player` as the format counts them, or undefined for a limit it does not count: an unlimited
 * ability, the Epic Action (`epicActionUsed` carries it), and a repeatable limit reset by anything but a phase's
 * or a round's end. `max` is the engine's per-player modified maximum.
 */
function limitRecordOf(limit: AbilityLimit, player: Player): { count: number; max: number; per: 'phase' | 'round' | 'game' } | undefined {
    if (limit.isEpicActionLimit()) {
        return undefined;
    }
    let record: { count: number; max: number; per: 'phase' | 'round' | 'game' | undefined };
    if (limit instanceof PerGameAbilityLimit) {
        record = { count: limit.currentForPlayer(), max: limit.maxForPlayer(), per: 'game' };
    } else if (limit instanceof PerPlayerPerGameAbilityLimitBase) {
        const per = limit instanceof RepeatableAbilityLimit ? limit.resetsOn : 'game';
        record = { count: limit.currentForPlayer(player), max: limit.maxForPlayer(player), per };
    } else {
        return undefined;
    }
    const { count, max, per } = record;
    if (per === undefined || !Number.isInteger(max) || max < 1) {
        return undefined;
    }
    return { count, max, per };
}
