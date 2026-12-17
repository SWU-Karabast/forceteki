/**
 * Tests for what a card's properties answer, and as of when (D-36 to D-39).
 *
 * A card has two views, and each answers about one moment (D-37). The last-known view holds the card's
 * characteristics as of the moment the reference represents: the instant the card left play, if it
 * left during the current action, and otherwise now. The current view holds the card as it is now,
 * presence included: where it is, whether it is in play, attached, attacking or defending. Presence
 * exists only on the current view. A selector's candidate is read on the current view (D-38).
 *
 * Each test of a recorded last-known view reads inside the action that wrote the record, because the
 * flush at the end of the action clears the record: while a prompt holds the action open, or at the
 * flush itself.
 *
 * The pending specs are open findings (register §B.3): the correct behavior, which the default does
 * not give yet.
 *
 * See long-term-project-docs/lki-redesign-decisions-and-insights.md.
 */

import { Aspect, KeywordName, Trait } from '../../../server/game/core/Constants';
import type { Card } from '../../../server/game/core/card/Card';
import { viewOf, type ICardStateGetter } from '../../../server/game/core/lki/CardStateGetter';

interface IFlushRead<T> {
    ran: boolean;
    value: T | null;
    error: unknown;
}

const flushHooks = new WeakMap<object, { read: (() => void) | null }>();

/**
 * Runs `read` at the next flush, which ends the action under test, while that action's records still
 * exist, and returns what it read. For reading a record when no prompt holds the action open.
 *
 * `read` runs inside the engine, so a failure is caught and handed back rather than thrown there.
 * Installed once per registry, because undo mode runs a spec body twice against the same registry.
 */
function readAtNextFlush<T>(registry, read: () => T): IFlushRead<T> {
    if (!flushHooks.has(registry)) {
        const hook = { read: null };
        const realFlush = registry.flushRecords.bind(registry);

        registry.flushRecords = () => {
            const pendingRead = hook.read;
            hook.read = null;
            if (pendingRead) {
                pendingRead();
            }
            realFlush();
        };

        flushHooks.set(registry, hook);
    }

    const result: IFlushRead<T> = { ran: false, value: null, error: null };
    flushHooks.get(registry).read = () => {
        result.ran = true;
        try {
            result.value = read();
        } catch (error) {
            result.error = error;
        }
    };
    return result;
}

describe('Last known information properties', function () {
    integration(function (contextRef) {
        describe('The last-known view', function () {
            it('answers characteristics as the unit left play', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates.forCard(context.helgait);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);

                // Helgait's When Defeated holds the action open, so its record is still there.
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');
                expect(context.helgait).toBeInZone('discard');

                const helgait = cardStates.getLastKnownProperties(context.helgait).asUnit();

                // Characteristics, as it left play: Academy Training's +2/+2 included.
                expect(helgait.title).toBe('Helgait');
                expect(helgait.controller).toBe(context.player1.player);
                expect(helgait.isNonLeaderUnit()).toBeTrue();
                expect(helgait.arena as string).toBe('groundArena');
                expect(helgait.wasInPlay()).toBeTrue();
                const inPlay = helgait.asInPlay();
                expect(inPlay.power).toBe(8);
                expect(inPlay.hp).toBe(6);
                expect(inPlay.damage).toBe(0);
                expect(inPlay.isUpgraded()).toBeTrue();
                expect(inPlay.upgrades).toEqual([cardStates.getIdentity(context.academyTraining)]);

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });

            it('records every characteristic of a unit as it left play, including what other cards gave it', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [
                            {
                                card: 'helgait#dooku-was-a-visionary',
                                exhausted: true,
                                damage: 1,
                                upgrades: ['enraged', 'shield', 'experience']
                            },
                            'wampa'
                        ]
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates.forCard(context.helgait);
                const helgaitRef = cardStates.getIdentity(context.helgait);
                const shieldRef = cardStates.getIdentity(context.helgait.upgrades.find((upgrade) => upgrade.isShield()));

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);

                // 6 printed power, +1 from Enraged and +1 from the Experience token.
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');
                expect(context.helgait).toBeInZone('discard');

                const helgait = cardStates.getLastKnownProperties(helgaitRef).asUnit();
                expect(helgait.title).toBe('Helgait');
                expect(helgait.subtitle).toBe('Dooku Was a Visionary');
                expect(helgait.unique).toBeTrue();
                expect(helgait.aspects).toEqual([Aspect.Cunning, Aspect.Villainy]);
                expect(helgait.hasSomeAspect(Aspect.Villainy)).toBeTrue();
                expect(helgait.hasEveryAspect([Aspect.Cunning, Aspect.Villainy])).toBeTrue();
                expect([...helgait.traits]).toEqual([Trait.Separatist]);
                expect(helgait.hasSomeTrait(Trait.Separatist)).toBeTrue();
                expect(helgait.hasEveryTrait([Trait.Separatist, Trait.Imperial])).toBeFalse();
                expect(helgait.cost).toBe(5);
                expect(helgait.printedCost).toBe(5);
                expect(helgait.hasCost()).toBeTrue();
                expect(helgait.printedPower).toBe(6);
                expect(helgait.printedHp).toBe(4);
                expect(helgait.defaultArena as string).toBe('groundArena');

                // Raid 2 came from Enraged, which the card in the discard pile no longer has.
                expect(helgait.keywords).toEqual([{ name: KeywordName.Raid, value: 2 }]);
                expect(helgait.hasSomeKeyword(KeywordName.Raid)).toBeTrue();
                expect(helgait.getNumericKeywordTotal(KeywordName.Raid)).toBe(2);
                expect(context.helgait.hasSomeKeyword(KeywordName.Raid)).toBeFalse();

                expect(helgait.isNonLeaderUnit()).toBeTrue();
                expect(helgait.isLeader()).toBeFalse();
                expect(helgait.isLeaderUnit()).toBeFalse();
                expect(helgait.isToken()).toBeFalse();
                expect(helgait.isUpgrade()).toBeFalse();
                expect(helgait.isBase()).toBeFalse();
                expect(helgait.isEvent()).toBeFalse();
                expect(helgait.canBeInPlay()).toBeTrue();
                expect(helgait.canBeExhausted()).toBeTrue();
                expect(helgait.canBeDamaged()).toBeTrue();

                const inPlay = helgait.asInPlay();
                expect(inPlay.power).toBe(8);
                expect(inPlay.hp).toBe(6);
                expect(inPlay.damage).toBe(1);
                expect(inPlay.remainingHp).toBe(5);
                expect(inPlay.exhausted).toBeTrue();
                expect(inPlay.upgrades.length).toBe(3);
                expect(inPlay.isUpgraded()).toBeTrue();
                expect(inPlay.hasShield()).toBeTrue();
                expect(inPlay.hasExperience()).toBeTrue();
                expect(inPlay.hasWeakness()).toBeFalse();

                // The Shield token left play with it, and its record holds what it was attached to.
                const shield = cardStates.getLastKnownProperties(shieldRef).asUpgrade()
                    .asInPlay();
                expect(shield.isShield()).toBeTrue();
                expect(shield.isToken()).toBeTrue();
                expect(shield.isTokenUpgrade()).toBeTrue();
                expect(shield.parentCard).toBe(helgaitRef);
                expect(shield.parentCardController).toBe(context.player1.player);

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });

            it('records who owned a unit and who controlled it, when they differ', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['rivals-fall']
                    },
                    player2: {
                        // Owned by player1, controlled by player2.
                        groundArena: [{ card: 'death-star-stormtrooper', owner: 'player1' }]
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;
                const asDefeated = cardStates.getIdentity(context.deathStarStormtrooper);

                const recorded = readAtNextFlush(context.game.lkiRegistry, () => {
                    const stormtrooper = cardStates.getLastKnownProperties(asDefeated);
                    return { owner: stormtrooper.owner, controller: stormtrooper.controller };
                });

                context.player1.clickCard(context.rivalsFall);
                context.player1.clickCard(context.deathStarStormtrooper);
                expect(context.deathStarStormtrooper).toBeInZone('discard', context.player1);

                // In its owner's discard pile the card is player1's; the record still has player2's control.
                expect(recorded.ran).toBeTrue();
                expect(recorded.error).toBeNull();
                expect(recorded.value.owner).toBe(context.player1.player);
                expect(recorded.value.controller).toBe(context.player2.player);
            });

            it('holds the card an upgrade was attached to, and who controlled it', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates.forCard(context.helgait);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');

                // The upgrade was defeated along with Helgait, in the same window.
                expect(context.academyTraining).toBeInZone('discard');
                const upgrade = cardStates.getLastKnownProperties(context.academyTraining).asUpgrade();

                expect(upgrade.printedUpgradePower).toBe(2);
                expect(upgrade.arena as string).toBe('groundArena');

                // What it was attached to is an in-play member, as a unit's stats are.
                expect(upgrade.wasInPlay()).toBeTrue();
                const attached = upgrade.asInPlay();
                expect(attached.parentCard).toBe(cardStates.getIdentity(context.helgait));
                expect(attached.parentUnit).toBe(cardStates.getIdentity(context.helgait));
                expect(attached.parentCardController).toBe(context.player1.player);

                // Whether it is attached now is asked of the current view.
                expect(cardStates.getCurrentProperties(context.academyTraining).isAttached()).toBeFalse();

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });

            it('withholds the members a card might not have until a check narrows to them', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['entrenched'],
                        groundArena: [{ card: 'wampa', upgrades: ['academy-training'] }]
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test. Each directive fails the build if its line starts compiling.
                const cardStates: ICardStateGetter = context.game.cardStates;

                // A base has no cost, so `cost` needs hasCost() first, and fails if forced through.
                const base = cardStates.getLastKnownProperties(context.p1Base);
                expect(base.hasCost()).toBeFalse();
                // @ts-expect-error - cost needs hasCost() first
                expect(() => base.cost).toThrowError(/Check hasCost\(\) first/);

                const wampa = cardStates.getLastKnownProperties(context.wampa);
                expect(wampa.hasCost() && wampa.cost).toBe(context.wampa.cost);

                // A unit always has a cost, so its view has `cost` without asking.
                expect(wampa.asUnit().cost).toBe(context.wampa.cost);

                // What an upgrade is attached to needs the in-play guard first, as a unit's stats do.
                const attached = cardStates.getLastKnownProperties(context.academyTraining).asUpgrade();
                // @ts-expect-error - parentCard needs the in-play guard first
                expect(attached.parentCard).toBe(cardStates.getIdentity(context.wampa));
                expect(attached.asInPlay().parentCard).toBe(cardStates.getIdentity(context.wampa));

                // An upgrade in hand is attached to nothing, so the read fails if forced through.
                const inHand = cardStates.getLastKnownProperties(context.entrenched).asUpgrade();
                expect(inHand.wasInPlay()).toBeFalse();
                // @ts-expect-error - parentCard needs the in-play guard first
                expect(() => inHand.parentCard).toThrowError(/Narrow with wasInPlay\(\) first/);
            });

            it('has no presence members, so where a card is now has to be asked of the current view', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test.
                const cardStates: ICardStateGetter = context.game.cardStates.forCard(context.helgait);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');

                // Helgait's view is backed by its record, Wampa's by the live card. A presence read on
                // either does not compile (each directive fails the build if its line starts compiling),
                // and fails if it is forced through, rather than answer about the wrong moment.
                const views = [
                    cardStates.getLastKnownProperties(context.helgait).asUnit(),
                    cardStates.getLastKnownProperties(context.wampa).asUnit()
                ];
                for (const view of views) {
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.isInPlay()).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.zoneName).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.zone).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.isAttached()).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.isResource()).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.isAttacking()).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.isDefending()).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.activeAttack).toThrowError(/getCurrentProperties/);
                    // @ts-expect-error - presence is only on the current view
                    expect(() => view.isSameCopy()).toThrowError(/getCurrentProperties/);
                }

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });
        });

        describe('The current view', function () {
            it('reads a card as it is now even while it has a record, presence included', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates.forCard(context.helgait);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');

                // Last known information: the unit as it left play.
                expect(cardStates.getLastKnownProperties(context.helgait).asUnit()
                    .wasInPlay()).toBeTrue();

                // The present: the card in the discard pile, out of play and in no arena, as a selector
                // candidate needs it (D-38).
                const now = cardStates.getCurrentProperties(context.helgait).asUnit();
                expect(now.isInPlay()).toBeFalse();
                expect(now.arena).toBeNull();
                expect(now.zoneName as string).toBe('discard');
                expect(now.isAttached()).toBeFalse();
                expect(now.isResource()).toBeFalse();
                expect(now.printedPower).toBe(6);

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });

            it('answers presence for a copy that no longer exists as a copy that is nowhere, and everything else only after isSameCopy()', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test.
                const cardStates: ICardStateGetter = context.game.cardStates.forCard(context.helgait);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');

                const asDefeated = cardStates.getIdentity(context.helgait);

                // Put Helgait straight back into play while its record still exists. Entering play
                // makes it a new copy.
                context.player1.moveCard(context.helgait, 'groundArena');
                expect(context.helgait).toBeInZone('groundArena');
                expect(cardStates.getIdentity(context.helgait)).not.toBe(asDefeated);

                // The defeated copy no longer exists, so it is nowhere, whatever the new copy is doing
                // (SWU 8.5.4): not in play, attached or a resource, in no zone, and in no attack. Presence
                // needs no check first...
                const defeatedNow = cardStates.getCurrentProperties(asDefeated);
                expect(defeatedNow.isSameCopy()).toBeFalse();
                expect(defeatedNow.isInPlay()).toBeFalse();
                expect(defeatedNow.isAttached()).toBeFalse();
                expect(defeatedNow.isResource()).toBeFalse();
                expect(defeatedNow.zoneName).toBeNull();
                expect(defeatedNow.zone).toBeNull();
                expect(defeatedNow.isAttacking()).toBeFalse();
                expect(defeatedNow.isDefending()).toBeFalse();
                expect(defeatedNow.activeAttack).toBeNull();

                // ...and the copy has nothing else to answer about now. Without isSameCopy() first, a read
                // does not compile (each directive fails the build if its line starts compiling), and fails
                // if it is forced through, rather than answer about the new copy.
                // @ts-expect-error - a reference's current view needs isSameCopy() first
                expect(() => defeatedNow.arena).toThrowError(/isSameCopy\(\) first/);
                // @ts-expect-error - a reference's current view needs isSameCopy() first
                expect(() => defeatedNow.asUnit()).toThrowError(/isSameCopy\(\) first/);
                // @ts-expect-error - a reference's current view needs isSameCopy() first
                expect(() => defeatedNow.hasWhenPlayedAbility()).toThrowError(/isSameCopy\(\) first/);

                // Card code gets its events untyped, so an event's `cardRef` reaches the getter as `any`.
                // An untyped argument gets the reference's view, which does not assume the copy exists.
                const event: any = { cardRef: asDefeated };
                expect(cardStates.getCurrentProperties(event.cardRef).zoneName).toBeNull();
                // @ts-expect-error - a reference's current view needs isSameCopy() first
                expect(() => cardStates.getCurrentProperties(event.cardRef).arena).toThrowError(/isSameCopy\(\) first/);

                // The new copy's reference is the same copy, which isSameCopy() narrows to the full view.
                const newCopyNow = cardStates.getCurrentProperties(cardStates.getIdentity(context.helgait));
                expect(newCopyNow.zoneName as string).toBe('groundArena');
                expect(newCopyNow.isInPlay()).toBeTrue();
                expect(newCopyNow.isSameCopy() && newCopyNow.asUnit().printedPower).toBe(6);

                // The defeated copy's last-known view still reads from its record.
                expect(cardStates.getLastKnownProperties(asDefeated).asUnit()
                    .asInPlay().power).toBe(8);

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });

            it('treats a card that moved into a hidden zone as a new copy', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates.forCard(context.helgait);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');

                // From the discard pile into a hidden zone, which makes it a new copy.
                const inDiscard = cardStates.getIdentity(context.helgait);
                context.player1.moveCard(context.helgait, 'hand');
                expect(cardStates.getIdentity(context.helgait)).not.toBe(inDiscard);

                // The copy that went to the discard pile is gone: it is nowhere.
                const gone = cardStates.getCurrentProperties(inDiscard);
                expect(gone.isSameCopy()).toBeFalse();
                expect(gone.isInPlay()).toBeFalse();
                expect(gone.zoneName).toBeNull();

                // The card in hand is read as it is there. Outside the arenas it is in no attack, which
                // the view answers where the card itself fails.
                const inHand = cardStates.getCurrentProperties(context.helgait).asUnit();
                expect(inHand.zoneName as string).toBe('hand');
                expect(inHand.isAttacking()).toBeFalse();
                expect(inHand.isDefending()).toBeFalse();
                expect(inHand.activeAttack).toBeNull();
                expect(() => context.helgait.isAttacking()).toThrowError();

                // An upgrade is never in an attack, so it answers the same, where the card has no such member.
                const upgradeNow = cardStates.getCurrentProperties(context.academyTraining);
                expect(upgradeNow.isAttacking()).toBeFalse();
                expect(upgradeNow.isDefending()).toBeFalse();
                expect(upgradeNow.activeAttack).toBeNull();

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });

            it('narrows to the members each kind of card has', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'wampa', damage: 1 }],
                        base: { card: 'echo-base', damage: 5 }
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;

                const wampa = cardStates.getCurrentProperties(context.wampa).asUnit()
                    .asInPlay();
                expect(wampa.power).toBe(4);
                expect(wampa.remainingHp).toBe(4);
                expect(wampa.exhausted).toBeFalse();
                expect(wampa.isAttacking()).toBeFalse();
                expect(wampa.arena as string).toBe('groundArena');

                const base = cardStates.getCurrentProperties(context.p1Base);
                expect(base.isUnit()).toBeFalse();
                expect(base.isBase()).toBeTrue();
                expect(base.canBeDamaged()).toBeTrue();
                expect(base.damage).toBe(5);
                expect(base.remainingHp).toBe(context.p1Base.getHp() - 5);
                expect(base.arena).toBeNull();

                const leader = cardStates.getCurrentProperties(context.p1Leader);
                expect(leader.isLeader()).toBeTrue();
                expect(leader.canBeExhausted()).toBeTrue();
                expect(leader.exhausted).toBeFalse();
                expect(leader.zoneName as string).toBe('base');
            });

            it('is the view the engine hands card code for a card it asks about, even while the card has a record', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['helgait#dooku-was-a-visionary', 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 6 Advantage tokens among targets');

                // Helgait's last-known view reads its record. The view the engine hands card code, as a
                // selector does its candidate, reads the card in the discard pile.
                const helgait = viewOf(context.helgait);
                expect(helgait.zoneName as string).toBe('discard');
                expect(helgait.isInPlay()).toBeFalse();
                expect(helgait.is(context.helgait)).toBeTrue();
                expect(viewOf(context.wampa).isInPlay()).toBeTrue();

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 6]
                ]));
            });
        });

        describe('Comparing copies', function () {
            it('says whether a view names the same copy as a card, a reference or another view', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['wampa', 'battlefield-marine']
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test.
                const cardStates: ICardStateGetter = context.game.cardStates;
                // LKI migration, temporary: a live Card names its current copy, and the getter takes one, until
                // D-40 removes the getter's Card overloads (C12), once no channel hands card code a Card. The
                // checks that hand one in go with them; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
                // Final form, roughly: `const ref = (context.game.cardStates as ICardStateInternal).getIdentity(context.wampa);` in place of `wampaCard`, read as `cardStates.getCurrentProperties(ref)` and `cardStates.getLastKnownProperties(ref)`, with no check that hands in a `Card`.
                const wampaCard: Card = context.wampa;

                const now = cardStates.getCurrentProperties(wampaCard);
                const wampaLki = cardStates.getLastKnownProperties(wampaCard);
                const ref = cardStates.getIdentity(wampaCard);

                // A view is not the card, so `===` between them is never true. `is()` compares copies.
                expect(now.is(wampaCard)).toBeTrue();
                expect(now.is(ref)).toBeTrue();
                expect(now.is(wampaLki)).toBeTrue();
                expect(wampaLki.is(now)).toBeTrue();
                expect(wampaLki.is(wampaCard)).toBeTrue();
                expect(now.is(context.battlefieldMarine)).toBeFalse();
                expect(now.is(null)).toBeFalse();
                expect(now.is(undefined)).toBeFalse();

                expect(now.isOneOf([context.battlefieldMarine, wampaCard])).toBeTrue();
                expect(now.isOneOf(new Set([ref]))).toBeTrue();
                expect(wampaLki.isOneOf([cardStates.getCurrentProperties(wampaCard)])).toBeTrue();
                expect(now.isOneOf([context.battlefieldMarine])).toBeFalse();
                expect(now.isOneOf([])).toBeFalse();
            });

            it('tells the copy that left play from the copy that came back', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['helgait#dooku-was-a-visionary', 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 6 Advantage tokens among targets');

                // In the discard pile Helgait is still the copy that was defeated, which its record describes.
                const asDefeated = cardStates.getIdentity(context.helgait);
                expect(cardStates.getLastKnownProperties(asDefeated).is(context.helgait)).toBeTrue();

                // Back in play, it is a new copy.
                context.player1.moveCard(context.helgait, 'groundArena');
                const defeatedNow = cardStates.getCurrentProperties(asDefeated);
                expect(defeatedNow.isSameCopy()).toBeFalse();

                // Comparing needs no isSameCopy() first: it asks only which copy a view names.
                expect(defeatedNow.is(asDefeated)).toBeTrue();
                expect(defeatedNow.is(context.helgait)).toBeFalse();
                expect(defeatedNow.isOneOf([context.helgait, context.wampa])).toBeFalse();
                expect(cardStates.getLastKnownProperties(asDefeated).is(context.helgait)).toBeFalse();
                expect(cardStates.getLastKnownProperties(asDefeated).is(asDefeated)).toBeTrue();
                expect(cardStates.getLastKnownProperties(context.helgait).is(asDefeated)).toBeFalse();

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 6]
                ]));
            });
        });

        describe('Kind checks', function () {
            it('narrow each view to the members of the kind of unit, upgrade or event they name', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['rivals-fall'],
                        groundArena: [{ card: 'wampa', upgrades: ['shield'] }],
                        leader: { card: 'luke-skywalker#faithful-friend', deployed: true }
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test. Each directive fails the build if its line starts compiling.
                const cardStates: ICardStateGetter = context.game.cardStates;
                const wampaCard: Card = context.wampa;
                const lukeCard: Card = context.p1Leader;
                const shieldCard = context.wampa.upgrades[0];

                const wampaLki = cardStates.getLastKnownProperties(wampaCard);
                // @ts-expect-error - printedPower needs a unit check first
                expect(wampaLki.printedPower).toBe(4);
                expect(wampaLki.isNonLeaderUnit() && wampaLki.printedPower).toBe(4);
                const wampaNow = cardStates.getCurrentProperties(wampaCard);
                // @ts-expect-error - printedPower needs a unit check first
                expect(wampaNow.printedPower).toBe(4);
                expect(wampaNow.isNonLeaderUnit() && wampaNow.printedPower).toBe(4);

                // A leader unit is always in play, so its check narrows to the in-play members as well.
                const lukeLki = cardStates.getLastKnownProperties(lukeCard);
                expect(lukeLki.isLeaderUnit() && lukeLki.power).toBe(4);
                const lukeNow = cardStates.getCurrentProperties(lukeCard);
                expect(lukeNow.isLeaderUnit() && lukeNow.power).toBe(4);

                const shield = cardStates.getLastKnownProperties(shieldCard);
                // @ts-expect-error - printedUpgradePower needs an upgrade check first
                expect(shield.printedUpgradePower).toBe(shieldCard.printedUpgradePower);
                expect(shield.isShield() && shield.printedUpgradePower).toBe(shieldCard.printedUpgradePower);

                const rivalsFall = cardStates.getLastKnownProperties(context.rivalsFall);
                // @ts-expect-error - cost needs hasCost() first
                expect(rivalsFall.cost).toBe(6);
                expect(rivalsFall.isEvent() && rivalsFall.cost).toBe(6);
            });
        });

        describe('Capability assertions', function () {
            it('narrow each view to damage, the ready state or cost, and fail on a card that has none', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['rivals-fall'],
                        groundArena: [{ card: 'wampa', damage: 1, exhausted: true }],
                        base: { card: 'echo-base', damage: 5 }
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test. Each directive fails the build if its line starts compiling.
                const cardStates: ICardStateGetter = context.game.cardStates;
                const wampaCard: Card = context.wampa;
                const baseCard: Card = context.p1Base;
                const rivalsFallCard: Card = context.rivalsFall;

                // A unit has all three, on both views.
                const wampaLki = cardStates.getLastKnownProperties(wampaCard);
                expect(wampaLki.asDamageable().damage).toBe(1);
                expect(wampaLki.asExhaustable().exhausted).toBeTrue();
                expect(wampaLki.asCosted().cost).toBe(context.wampa.cost);
                const wampaNow = cardStates.getCurrentProperties(wampaCard);
                expect(wampaNow.asDamageable().remainingHp).toBe(4);
                expect(wampaNow.asExhaustable().exhausted).toBeTrue();
                expect(wampaNow.asCosted().printedCost).toBe(context.wampa.printedCost);

                // A base takes damage, but has no cost and is never exhausted.
                const baseLki = cardStates.getLastKnownProperties(baseCard);
                // @ts-expect-error - damage needs canBeDamaged() or asDamageable() first
                expect(baseLki.damage).toBe(5);
                expect(baseLki.asDamageable().damage).toBe(5);
                expect(() => baseLki.asCosted()).toThrowError(/to be a card with a cost/);
                expect(() => baseLki.asExhaustable()).toThrowError(/to be a card that can be exhausted/);
                const baseNow = cardStates.getCurrentProperties(baseCard);
                expect(baseNow.asDamageable().damage).toBe(5);
                expect(() => baseNow.asCosted()).toThrowError(/to be a card with a cost/);
                expect(() => baseNow.asExhaustable()).toThrowError(/to be a card that can be exhausted/);

                // A card typed as a base (the harness types `p1Base` so, as `Player.base` is) gets a base's view
                // from either getter, so it needs no narrowing.
                expect(cardStates.getLastKnownProperties(context.p1Base).damage).toBe(5);
                expect(cardStates.getCurrentProperties(context.p1Base).remainingHp).toBe(context.p1Base.getHp() - 5);
                expect(cardStates.getLastKnownProperties(context.p1Base).isUpgraded()).toBeFalse();

                // An untyped one, such as an event's card (card code gets its events untyped), gets the general
                // view, as a `Card` does.
                const event: any = { card: context.p1Base };
                // @ts-expect-error - the general view's damage needs canBeDamaged() or asDamageable() first
                expect(cardStates.getLastKnownProperties(event.card).damage).toBe(5);

                // An event has a cost, but never takes damage.
                expect(cardStates.getLastKnownProperties(rivalsFallCard).asCosted().cost).toBe(6);
                expect(() => cardStates.getLastKnownProperties(rivalsFallCard).asDamageable()).toThrowError(/to be a card that can be damaged/);
                expect(() => cardStates.getCurrentProperties(rivalsFallCard).asDamageable()).toThrowError(/to be a card that can be damaged/);
            });

            it('ask about the view\'s moment: a unit takes damage only in play, and is ready or exhausted only in play or as a resource', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['battlefield-marine'],
                        resources: ['atst'],
                        discard: ['wampa']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;
                const inHand: Card = context.battlefieldMarine;
                const resource: Card = context.atst;
                const inDiscard: Card = context.wampa;
                const leader: Card = context.p1Leader;

                // The card's own checks ask about the kind only, so they answer true for a unit in hand.
                expect(inHand.canBeDamaged()).toBeTrue();
                expect(inHand.canBeExhausted()).toBeTrue();

                const inHandLki = cardStates.getLastKnownProperties(inHand);
                expect(inHandLki.canBeDamaged()).toBeFalse();
                expect(inHandLki.canBeExhausted()).toBeFalse();
                expect(() => inHandLki.asDamageable()).toThrowError(/to be a card that can be damaged, but it is a basicUnit in hand/);
                expect(() => inHandLki.asExhaustable()).toThrowError(/to be a card that can be exhausted, but it is a basicUnit in hand/);
                const inHandNow = cardStates.getCurrentProperties(inHand);
                expect(inHandNow.canBeDamaged()).toBeFalse();
                expect(inHandNow.canBeExhausted()).toBeFalse();
                expect(() => inHandNow.asDamageable()).toThrowError(/to be a card that can be damaged, but it is a basicUnit in hand/);

                // A unit in the resource zone is ready or exhausted, but takes no damage.
                const resourceNow = cardStates.getCurrentProperties(resource);
                expect(resourceNow.canBeExhausted()).toBeTrue();
                expect(resourceNow.asExhaustable().exhausted).toBeFalse();
                expect(resourceNow.canBeDamaged()).toBeFalse();
                expect(cardStates.getLastKnownProperties(resource).canBeExhausted()).toBeTrue();

                // A unit in the discard pile is neither.
                const inDiscardLki = cardStates.getLastKnownProperties(inDiscard);
                expect(inDiscardLki.canBeDamaged()).toBeFalse();
                expect(inDiscardLki.canBeExhausted()).toBeFalse();
                expect(() => inDiscardLki.asExhaustable()).toThrowError(/to be a card that can be exhausted, but it is a basicUnit in discard/);

                // A leader in the base zone is ready or exhausted, and takes damage only once deployed.
                const leaderNow = cardStates.getCurrentProperties(leader);
                expect(leaderNow.canBeExhausted()).toBeTrue();
                expect(leaderNow.canBeDamaged()).toBeFalse();
                expect(() => leaderNow.asDamageable()).toThrowError(/to be a card that can be damaged, but it is a leader in base/);
            });

            it('read a record as the card left play, and fail on a record of a card that has none', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [
                            { card: 'helgait#dooku-was-a-visionary', exhausted: true, damage: 1, upgrades: ['shield'] },
                            'wampa'
                        ]
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;
                const shieldRef = cardStates.getIdentity(context.helgait.upgrades[0]);

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);

                // Helgait's When Defeated holds the action open, so its record and its Shield's are still there.
                expect(context.player1).toHavePrompt('Distribute 6 Advantage tokens among targets');
                expect(context.helgait).toBeInZone('discard');

                // The record holds what the unit was: damaged and exhausted, which the card in the
                // discard pile no longer is.
                const helgait = cardStates.getLastKnownProperties(context.helgait);
                expect(helgait.asDamageable().damage).toBe(1);
                expect(helgait.asExhaustable().exhausted).toBeTrue();
                expect(helgait.asCosted().cost).toBe(5);

                // An upgrade never takes damage, so its record fails as the card would.
                const shield = cardStates.getLastKnownProperties(shieldRef);
                expect(shield.canBeDamaged()).toBeFalse();
                expect(() => shield.asDamageable()).toThrowError(/to be a card that can be damaged, but it was a tokenUpgrade in groundArena when it was recorded/);

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 6]
                ]));
            });
        });

        describe('Questions about related cards', function () {
            it('ask a unit or a base about its upgrades, and an upgrade what it is attached to, by copy', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['entrenched'],
                        groundArena: [{ card: 'wampa', upgrades: ['academy-training'] }, 'battlefield-marine'],
                        base: { card: 'kestro-city', upgrades: ['landing-pad'] }
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test.
                const cardStates: ICardStateGetter = context.game.cardStates;
                // LKI migration, temporary: a live Card names its current copy, and the getter takes one, until
                // D-40 removes the getter's Card overloads (C12), once no channel hands card code a Card. The
                // checks that hand one in go with them; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
                // Final form, roughly: `const wampaRef = (context.game.cardStates as ICardStateInternal).getIdentity(context.wampa);` in place of `wampaCard`, and the same for `trainingCard`, `landingPadCard` and `baseCard`, with no check that hands in a `Card`.
                const wampaCard: Card = context.wampa;
                const trainingCard: Card = context.academyTraining;
                const landingPadCard: Card = context.landingPad;
                const baseCard: Card = context.p1Base;

                // The card, its reference and a view of it all name the same copy of the upgrade.
                const wampa = cardStates.getCurrentProperties(wampaCard).asUnit()
                    .asInPlay();
                expect(wampa.hasUpgrade(trainingCard)).toBeTrue();
                expect(wampa.hasUpgrade(cardStates.getIdentity(trainingCard))).toBeTrue();
                expect(wampa.hasUpgrade(cardStates.getLastKnownProperties(trainingCard))).toBeTrue();
                expect(wampa.hasUpgrade(context.entrenched)).toBeFalse();
                expect(wampa.hasUpgradeWithTrait(Trait.Learned)).toBeTrue();
                expect(wampa.hasUpgradeWithTrait(Trait.Condition)).toBeFalse();

                const base = cardStates.getCurrentProperties(baseCard);
                expect(base.isBase() && base.hasUpgrade(landingPadCard)).toBeTrue();
                expect(base.isBase() && base.hasUpgradeWithTrait(Trait.Fortification)).toBeTrue();

                const training = cardStates.getCurrentProperties(trainingCard).asUpgrade()
                    .asInPlay();
                expect(training.isAttachedTo(wampaCard)).toBeTrue();
                expect(training.isAttachedTo(cardStates.getIdentity(wampaCard))).toBeTrue();
                expect(training.isAttachedTo(context.battlefieldMarine)).toBeFalse();
                expect(training.isAttachedToBase()).toBeFalse();

                const landingPad = cardStates.getCurrentProperties(landingPadCard).asUpgrade()
                    .asInPlay();
                expect(landingPad.isAttachedToBase()).toBeTrue();
                expect(landingPad.isAttachedTo(baseCard)).toBeTrue();

                // The last-known view of a card with no record reads the card, and answers the same.
                const wampaLki = cardStates.getLastKnownProperties(wampaCard).asUnit()
                    .asInPlay();
                expect(wampaLki.hasUpgrade(trainingCard)).toBeTrue();
                expect(wampaLki.hasUpgradeWithTrait(Trait.Learned)).toBeTrue();
                const trainingLki = cardStates.getLastKnownProperties(trainingCard).asUpgrade()
                    .asInPlay();
                expect(trainingLki.isAttachedTo(wampaCard)).toBeTrue();
                expect(trainingLki.isAttachedToBase()).toBeFalse();
            });

            it('answer from the records of a unit and its upgrade that left play', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: [{ card: 'helgait#dooku-was-a-visionary', upgrades: ['academy-training'] }, 'wampa']
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.helgait);
                expect(context.player1).toHavePrompt('Distribute 8 Advantage tokens among targets');
                expect(context.academyTraining).toBeInZone('discard');

                const helgait = cardStates.getLastKnownProperties(context.helgait).asUnit()
                    .asInPlay();
                expect(helgait.hasUpgrade(context.academyTraining)).toBeTrue();
                expect(helgait.hasUpgrade(context.wampa)).toBeFalse();
                expect(helgait.hasUpgradeWithTrait(Trait.Learned)).toBeTrue();
                expect(helgait.hasUpgradeWithTrait(Trait.Condition)).toBeFalse();

                const training = cardStates.getLastKnownProperties(context.academyTraining).asUpgrade()
                    .asInPlay();
                expect(training.isAttachedTo(context.helgait)).toBeTrue();
                expect(training.isAttachedTo(context.wampa)).toBeFalse();
                expect(training.isAttachedToBase()).toBeFalse();

                context.player1.setDistributeTokenUpgradePromptState(new Map([
                    [context.wampa, 8]
                ]));
            });
        });

        describe('Ability questions', function () {
            it('ask the current view which abilities a card has now', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['helgait#dooku-was-a-visionary', 'wampa', 'battlefield-marine'],
                        spaceArena: ['cartel-spacer']
                    }
                });

                const { context } = contextRef;

                // Typed explicitly, because the harness hands out the game untyped and the compiler is
                // half of this test. Each directive fails the build if its line starts compiling.
                const cardStates: ICardStateGetter = context.game.cardStates;
                const now = (card: Card) => cardStates.getCurrentProperties(card);

                expect(now(context.helgait).hasWhenDefeatedAbility()).toBeTrue();
                expect(now(context.helgait).hasWhenPlayedAbility()).toBeFalse();
                expect(now(context.cartelSpacer).hasWhenPlayedAbility()).toBeTrue();
                expect(now(context.cartelSpacer).hasWhenDefeatedAbility()).toBeFalse();

                // Wampa's one ability is a keyword, Overwhelm. Battlefield Marine has none.
                expect(now(context.helgait).hasAnyAbility()).toBeTrue();
                expect(now(context.wampa).hasAnyAbility()).toBeTrue();
                expect(now(context.battlefieldMarine).hasAnyAbility()).toBeFalse();

                // The last-known view leaves abilities out, and fails if a question is forced through.
                const helgaitLki = cardStates.getLastKnownProperties(context.helgait);
                // @ts-expect-error - abilities are asked of the current view
                expect(() => helgaitLki.hasWhenDefeatedAbility()).toThrowError(/getCurrentProperties/);
                // @ts-expect-error - abilities are asked of the current view
                expect(() => helgaitLki.hasWhenPlayedAbility()).toThrowError(/getCurrentProperties/);
                // @ts-expect-error - abilities are asked of the current view
                expect(() => helgaitLki.hasAnyAbility()).toThrowError(/getCurrentProperties/);
            });
        });

        describe('A pilot', function () {
            it('is recorded as the upgrade it was, on the vehicle it flew', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        spaceArena: [{ card: 'green-squadron-awing', upgrades: ['nien-nunb#loyal-copilot'] }]
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;
                const awingRef = cardStates.getIdentity(context.greenSquadronAwing);
                const nienRef = cardStates.getIdentity(context.nienNunb);

                const recorded = readAtNextFlush(context.game.lkiRegistry, () => {
                    const nien = cardStates.getLastKnownProperties(nienRef);
                    return {
                        type: nien.type as string,
                        isUnit: nien.isUnit(),
                        parentCard: nien.isUpgrade() && nien.wasInPlay() ? nien.parentCard : null,
                        arena: nien.arena as string
                    };
                });

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.greenSquadronAwing);
                expect(context.nienNunb).toBeInZone('discard', context.player1);

                expect(recorded.ran).toBeTrue();
                expect(recorded.error).toBeNull();
                expect(recorded.value.type).toBe('nonLeaderUnitUpgrade');
                expect(recorded.value.isUnit).toBeFalse();
                expect(recorded.value.parentCard).toBe(awingRef);
                expect(recorded.value.arena).toBe('spaceArena');
            });

            // Open finding F2 (register §B.3). Card code that filters a zone itself, outside a selector,
            // reads through the default getter, which answers from the record for the rest of the action
            // the card left play in. The call below may change with the fix (D-38 is open).
            xit('reads a pilot taken from the discard pile, in the action he went there, as the unit he is there', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        spaceArena: [{ card: 'green-squadron-awing', upgrades: ['nien-nunb#loyal-copilot'] }]
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;

                // What an opted-in card's getter does with a card it took from a zone: resolve the card's
                // identity now, and read it.
                const fromDiscard = readAtNextFlush(context.game.lkiRegistry, () => {
                    const nien = context.player1.player.discardZone.cards.find((card) => card === context.nienNunb);
                    return cardStates.getLastKnownProperties(cardStates.getIdentity(nien)).isUnit();
                });

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.greenSquadronAwing);
                expect(context.nienNunb).toBeInZone('discard', context.player1);

                expect(fromDiscard.error).toBeNull();
                expect(fromDiscard.value).toBeTrue();
            });
        });

        describe('A leader unit', function () {
            it('is recorded as the unit it was', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'luke-skywalker#faithful-friend', deployed: true }
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;
                const asUnit = cardStates.getIdentity(context.p1Leader);

                const recorded = readAtNextFlush(context.game.lkiRegistry, () => {
                    const luke = cardStates.getLastKnownProperties(asUnit);
                    return {
                        isUnit: luke.isUnit(),
                        isLeaderUnit: luke.isLeaderUnit(),
                        exhausted: luke.canBeExhausted() ? luke.exhausted : null,
                        arena: luke.arena as string
                    };
                });

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.p1Leader);
                expect(context.p1Leader).toBeInZone('base');
                expect(context.p1Leader.exhausted).toBeTrue();

                expect(recorded.error).toBeNull();
                expect(recorded.value).toEqual({ isUnit: true, isLeaderUnit: true, exhausted: false, arena: 'groundArena' });
            });

            // Open finding F1 (register §B.3). When a leader unit is defeated its leader side enters play
            // as a new copy (SWU 3.4.5, 8.7), but the engine keeps the identity, so for the rest of the
            // action a read of the leader is answered from the defeated unit's record.
            xit('reads the leader as the leader it has become, in the action its unit was defeated', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        leader: { card: 'luke-skywalker#faithful-friend', deployed: true }
                    },
                    player2: {
                        hasInitiative: true,
                        hand: ['rivals-fall']
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;

                const afterDefeat = readAtNextFlush(context.game.lkiRegistry, () => {
                    const luke = cardStates.getLastKnownProperties(cardStates.getIdentity(context.p1Leader));
                    return { isUnit: luke.isUnit(), exhausted: luke.canBeExhausted() ? luke.exhausted : null };
                });

                context.player2.clickCard(context.rivalsFall);
                context.player2.clickCard(context.p1Leader);
                expect(context.p1Leader).toBeInZone('base');

                expect(afterDefeat.error).toBeNull();
                expect(afterDefeat.value).toEqual({ isUnit: false, exhausted: true });
            });
        });

        describe('When a unit leaves play and moves into a hidden zone in the same action', function () {
            it('keeps the record of the unit as it left play', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['bombing-run'],
                        groundArena: ['hk47#exclamation-die-meatbag', { card: 'moff-gideon#remnant-commander', damage: 2 }],
                        resources: 10
                    },
                    player2: {
                        // Owned by player1 but controlled by player2, so it goes to player1's discard pile,
                        // where Moff Gideon can return it, and player1 controls it there.
                        groundArena: [{ card: 'death-star-stormtrooper', owner: 'player1' }]
                    }
                });

                const { context } = contextRef;

                // 3 damage to each ground unit defeats the Stormtrooper and Moff Gideon. HK-47 survives.
                context.player1.clickCard(context.bombingRun);
                context.player1.clickPrompt('Ground');
                expect(context.deathStarStormtrooper).toBeInZone('discard', context.player1);
                expect(context.moffGideon).toBeInZone('discard', context.player1);

                // Both triggers are player1's. Moff Gideon's goes first and returns the Stormtrooper to
                // hand: a move into a hidden zone, which records the Stormtrooper again under the same
                // identity, this time as it sat in the discard pile, controlled by player1.
                context.player1.clickPrompt('Return a non-unique Imperial unit from your discard pile to your hand.');
                context.player1.clickCard(context.deathStarStormtrooper);
                expect(context.deathStarStormtrooper).toBeInZone('hand', context.player1);

                // HK-47 then deals 1 damage to "its controller's base", read from the record of the
                // defeat it triggered on: player2 controlled the Stormtrooper when it left play. Had the
                // second record replaced the first, the damage would land on player1's base.
                expect(context.player2.base.damage).toBe(1);
                expect(context.player1.base.damage).toBe(0);
            });

            // Open finding F3 (register §B.3). The identity keeps the first record, the defeat's, so a
            // reference bound to the later move reads the defeat's record too. 8.11 makes the move's own
            // last known information the card as it was in the discard pile.
            xit('reads the card as it was in the discard pile through the reference of the move that took it to hand', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['bombing-run'],
                        groundArena: ['hk47#exclamation-die-meatbag', { card: 'moff-gideon#remnant-commander', damage: 2 }],
                        resources: 10
                    },
                    player2: {
                        groundArena: [{ card: 'death-star-stormtrooper', owner: 'player1' }]
                    }
                });

                const { context } = contextRef;
                const cardStates = context.game.cardStates;

                let fromMove = null;
                context.game.on('onCardMoved:postResolve', (event) => {
                    if (fromMove === null && event.card === context.deathStarStormtrooper && event.cardRef) {
                        const stormtrooper = cardStates.getLastKnownProperties(event.cardRef);
                        fromMove = {
                            controller: stormtrooper.controller,
                            arena: stormtrooper.arena,
                            wasInPlay: stormtrooper.wasInPlay()
                        };
                    }
                });

                context.player1.clickCard(context.bombingRun);
                context.player1.clickPrompt('Ground');
                context.player1.clickPrompt('Return a non-unique Imperial unit from your discard pile to your hand.');
                context.player1.clickCard(context.deathStarStormtrooper);
                expect(context.deathStarStormtrooper).toBeInZone('hand', context.player1);

                expect(fromMove).not.toBeNull();
                expect(fromMove.controller).toBe(context.player1.player);
                expect(fromMove.arena).toBeNull();
                expect(fromMove.wasInPlay).toBeFalse();
            });
        });
    });
});
