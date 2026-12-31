/**
 * The narrowing a read of a member needs on a view, and a read through the getter as a note's final form writes it.
 * The type-check loop adds the narrowing where a rewritten read does not compile (`check.ts`); a final form adds it
 * wherever a view on its own needs it, since nothing before the read narrows that view (`render.ts`).
 */

import type { ReceiverKind } from './analysis';
import type { ViewKind } from './cardMembers';
import { cardMembers, inPlayMembers, viewGetters } from './cardMembers';

/** A check that makes a member reachable where today's read gives `undefined` on a card without it. */
export type GuardCheck = 'hasCost' | 'canBeExhausted' | 'canBeDamaged';

/** The assertion that narrows a view to what each guard checks for. */
export const ASSERTION_FOR: Readonly<Record<GuardCheck, string>> = {
    hasCost: '.asCosted()',
    canBeExhausted: '.asExhaustable()',
    canBeDamaged: '.asDamageable()'
};

const UNIT_NARROWED = /Unit(InPlay)?Properties/;
const UPGRADE_NARROWED = /Upgrade(InPlay)?Properties/;

/**
 * What a member that only some kinds of card have needs on a view: narrowing to insert between the view and the
 * member (`.asUnit().asInPlay()`), or the check that makes it reachable on a card no type says has it, which the
 * type-check loop writes as a guard or an assertion (`check.ts`, `capabilityFor`).
 */
export type Narrowing = { readonly chain: string } | { readonly check: GuardCheck };

/**
 * The narrowing for a member, by its name on the views, on a card the original code's type says is `receiverKind`,
 * in a view of `narrowedType` (the type the compiler names where the read does not compile; empty for a view nothing
 * has narrowed). `null` where the member needs none, or where nothing gives it.
 */
export function narrowingFor(member: string, receiverKind: ReceiverKind, narrowedType = ''): Narrowing | null {
    // Narrowing to a kind: empty when the view is already narrowed; an assertion when the original code's type said
    // the card is that kind, so today's read would throw on any other; `null` when neither holds.
    const asUnit = UNIT_NARROWED.test(narrowedType) ? '' : (receiverKind === 'unit' ? '.asUnit()' : null);
    const asUpgrade = UPGRADE_NARROWED.test(narrowedType) ? '' : (receiverKind === 'upgrade' ? '.asUpgrade()' : null);
    switch (member) {
        // only a unit has these, and only in play: today's read throws on anything else
        case 'power':
        case 'hasShield':
        case 'hasExperience':
        case 'hasWeakness':
            return { chain: `${asUnit ?? '.asUnit()'}.asInPlay()` };
        case 'printedPower':
        case 'printedHp':
        case 'defaultArena':
        case 'isAttacking':
            return { chain: asUnit ?? '.asUnit()' };
        case 'printedUpgradePower':
        case 'printedUpgradeHp':
            return { chain: asUpgrade ?? '.asUpgrade()' };

        // a unit in play has these, and so does a base
        case 'isUpgraded':
        case 'damage':
        case 'hp':
        case 'remainingHp':
            return asUnit !== null ? { chain: `${asUnit}.asInPlay()` } : { check: 'canBeDamaged' };
        case 'isDefending':
        case 'activeAttack':
            return asUnit !== null ? { chain: asUnit } : { check: 'canBeDamaged' };
        case 'exhausted':
            return asUnit !== null ? { chain: `${asUnit}.asInPlay()` } : { check: 'canBeExhausted' };

        // a card with no cost reads `undefined` today
        case 'cost':
        case 'printedCost':
            if (asUnit !== null || asUpgrade !== null) {
                return { chain: asUnit ?? asUpgrade };
            }
            return { check: 'hasCost' };

        // card-valued: on `Card`, `parentCard` fails unless the card is attached and in play, which on the views means
        // an upgrade in play; a unit's `upgrades` and `capturedUnits` fail unless it is in play
        case 'parentCard':
        case 'parentUnit':
            return { chain: `${UPGRADE_NARROWED.test(narrowedType) ? '' : '.asUpgrade()'}.asInPlay()` };
        case 'upgrades':
        case 'capturedUnits':
            return asUnit !== null ? { chain: `${asUnit}.asInPlay()` } : null;
        default:
            return null;
    }
}

/**
 * The narrowing a final form writes before a member, on a view nothing has narrowed: the type-check loop's for it,
 * with the assertion where that is a check (`.asCosted()`), and `.asUnit().asInPlay()` before an in-play member that
 * the loop leaves to a hand fix. A presence member is the current view's, which every card's has, and a base's view has
 * a base's members, so neither is narrowed.
 */
function finalChain(viewName: string, receiverKind: ReceiverKind, presence: boolean): string {
    if (presence || receiverKind === 'base') {
        return '';
    }
    if (viewName === 'parentCardController') {
        return '.asUpgrade().asInPlay()';
    }
    const narrowing = narrowingFor(viewName, receiverKind);
    if (narrowing === null) {
        return inPlayMembers.has(viewName) ? '.asUnit().asInPlay()' : '';
    }
    return 'chain' in narrowing ? narrowing.chain : ASSERTION_FOR[narrowing.check];
}

/** A read through the getter, for {@link getterRead}. */
export interface IGetterRead {
    readonly view: ViewKind;

    /** The getter's argument, the card, as the final form writes it. */
    readonly argument: string;

    /** The member, by its name on `Card` (`getPower`), or by its name on the views where `Card` has none of it. */
    readonly member: string;

    /** What the original code's type says the card is, which decides the narrowing. */
    readonly receiverKind: ReceiverKind;

    /** The arguments of a member called on the view; `null` for one that is read, as a renamed accessor is there. */
    readonly args?: string | null;
}

/**
 * What a final form writes after a view to read a member on it: the narrowing the member needs on a view of its own
 * ({@link finalChain}), and the member by its name on the views (`getPower()` is `power`, `name` is `title`), called
 * where it is a method of theirs. `parentCardController`, which `render.ts` reads on an upgrade in place of
 * `parentCard.controller`, is the upgrade's.
 */
function memberRead(read: Omit<IGetterRead, 'view' | 'argument'>): string {
    const known = cardMembers.get(read.member);
    const args = read.args ?? null;
    const viewName = known?.viewName ?? read.member;
    const called = known ? known.calledOnView : args !== null;
    return `${finalChain(viewName, read.receiverKind, !!known?.presence)}.${viewName}${called ? `(${args ?? ''})` : ''}`;
}

/**
 * A read through the getter, as a note's final form writes it: `cardStates.getLastKnownProperties(<card>)` and the
 * member's read on the view ({@link memberRead}). Rough: nothing type-checks it.
 */
export function getterRead(read: IGetterRead): string {
    return `cardStates.${viewGetters[read.view]}(${read.argument})${memberRead(read)}`;
}

/**
 * A read on a current view card code holds (a candidate, or a card a zone query gives), as a note's final form writes
 * it: the view, then the member's read on it ({@link memberRead}), with no getter. `read.view` is not used: the view is
 * of the card as it is now. Rough: nothing type-checks it.
 */
export function viewRead(read: IGetterRead): string {
    return `${read.argument}${memberRead(read)}`;
}
