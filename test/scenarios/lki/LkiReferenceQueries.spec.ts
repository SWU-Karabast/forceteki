/**
 * Engine queries that card code asks about a card, and that take a reference to it as well as the card:
 * the state watchers' "this phase" questions and an upgrade's `canAttach` (D-38). They answer about the
 * card's current copy, so a reference must name that copy, and one to an earlier copy fails rather than
 * answer about the new one. LKI phase 4 keys the watchers by identity, which lets them answer about an
 * earlier copy too.
 *
 * The getter and the watchers are typed explicitly, because the harness hands out the game untyped and
 * the overloads that take a reference are half of each test.
 *
 * See long-term-project-docs/lki-redesign-decisions-and-insights.md.
 */

import type { ICardStateGetter } from '../../../server/game/core/lki/CardStateGetter';
import type { AttacksThisPhaseWatcher } from '../../../server/game/stateWatchers/AttacksThisPhaseWatcher';
import type { BasesHealedThisPhaseWatcher } from '../../../server/game/stateWatchers/BasesHealedThisPhaseWatcher';
import type { CardsDefeatedThisPhaseWatcher } from '../../../server/game/stateWatchers/CardsDefeatedThisPhaseWatcher';
import type { DamageDealtThisPhaseWatcher } from '../../../server/game/stateWatchers/DamageDealtThisPhaseWatcher';
import type { UnitsHealedThisPhaseWatcher } from '../../../server/game/stateWatchers/UnitsHealedThisPhaseWatcher';

describe('Engine queries that take a reference', function () {
    integration(function (contextRef) {
        describe('A state watcher', function () {
            it('answers whether a unit was defeated this phase about the copy a reference names', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['rivals-fall']
                    },
                    player2: {
                        groundArena: ['wampa', 'battlefield-marine']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;
                const defeats: CardsDefeatedThisPhaseWatcher = context.game.abilityHelper.stateWatchers.cardsDefeatedThisPhase();

                context.player1.clickCard(context.rivalsFall);
                context.player1.clickCard(context.wampa);
                expect(context.wampa).toBeInZone('discard');

                // In the discard pile the card is still the copy that was defeated.
                const defeated = cardStates.getIdentity(context.wampa);
                expect(defeats.wasDefeatedThisPhase(defeated)).toBeTrue();
                expect(defeats.wasDefeatedThisPhase(cardStates.getIdentity(context.battlefieldMarine))).toBeFalse();

                // Back in play, the card is a new copy, which was not defeated. The watcher keys by card and
                // in-play id, so it has no answer about the defeated copy any more, and a reference to it fails.
                context.player2.moveCard(context.wampa, 'groundArena');
                expect(defeats.wasDefeatedThisPhase(cardStates.getIdentity(context.wampa))).toBeFalse();
                // LKI migration, temporary: the step after D-40's flip (C9) keys the watchers by identity, and this then
                // expects an answer about the defeated copy; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
                // Final form, roughly: `expect(defeats.wasDefeatedThisPhase(defeated)).toBeTrue();`.
                expect(() => defeats.wasDefeatedThisPhase(defeated)).toThrowError(/earlier copy/);
            });

            it('answers who attacked, dealt damage and was damaged this phase about the copy a reference names', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        groundArena: ['wampa', 'battlefield-marine']
                    },
                    player2: {
                        groundArena: ['consular-security-force']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;
                const attacks: AttacksThisPhaseWatcher = context.game.abilityHelper.stateWatchers.attacksThisPhase();
                const damage: DamageDealtThisPhaseWatcher = context.game.abilityHelper.stateWatchers.damageDealtThisPhase();

                context.player1.clickCard(context.wampa);
                context.player1.clickCard(context.consularSecurityForce);
                expect(context.consularSecurityForce.damage).toBe(4);

                const wampa = cardStates.getIdentity(context.wampa);
                const marine = cardStates.getIdentity(context.battlefieldMarine);
                const securityForce = cardStates.getIdentity(context.consularSecurityForce);

                expect(attacks.cardDidAttack(wampa)).toBeTrue();
                expect(attacks.cardDidAttack(marine)).toBeFalse();
                expect(damage.unitHasDealtDamage(wampa)).toBeTrue();
                expect(damage.unitHasDealtDamage(marine)).toBeFalse();
                expect(damage.wasUnitDamagedThisPhase(securityForce)).toBeTrue();
                expect(damage.wasUnitDamagedThisPhase(marine)).toBeFalse();

                // Wampa leaves play and comes back as a new copy, which has not attacked.
                context.player1.moveCard(context.wampa, 'discard');
                context.player1.moveCard(context.wampa, 'groundArena');
                expect(attacks.cardDidAttack(cardStates.getIdentity(context.wampa))).toBeFalse();
                // LKI migration, temporary: the step after D-40's flip (C9) keys the watchers by identity, and these then
                // expect an answer about the copy that left play; see "Coming next" in long-term-project-docs/lki-migration-guide.md.
                // Final form, roughly: `expect(attacks.cardDidAttack(wampa)).toBeTrue();` and `expect(damage.unitHasDealtDamage(wampa)).toBeTrue();`.
                expect(() => attacks.cardDidAttack(wampa)).toThrowError(/earlier copy/);
                expect(() => damage.unitHasDealtDamage(wampa)).toThrowError(/earlier copy/);
            });

            it('answers whether a unit or a base was healed this phase about the copy a reference names', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['repair', 'smugglers-aid'],
                        groundArena: [{ card: 'wampa', damage: 3 }, { card: 'battlefield-marine', damage: 1 }],
                        base: { card: 'echo-base', damage: 5 }
                    },
                    player2: {
                        base: { card: 'kestro-city', damage: 5 }
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;
                const units: UnitsHealedThisPhaseWatcher = context.game.abilityHelper.stateWatchers.unitsHealedThisPhase();
                const bases: BasesHealedThisPhaseWatcher = context.game.abilityHelper.stateWatchers.basesHealedThisPhase();

                context.player1.clickCard(context.repair);
                context.player1.clickCard(context.wampa);
                expect(context.wampa.damage).toBe(0);

                context.player2.passAction();

                context.player1.clickCard(context.smugglersAid);
                expect(context.p1Base.damage).toBe(2);

                expect(units.wasHealedThisPhase(cardStates.getIdentity(context.wampa))).toBeTrue();
                expect(units.wasHealedThisPhase(cardStates.getIdentity(context.battlefieldMarine))).toBeFalse();
                expect(bases.wasHealedThisPhase(cardStates.getIdentity(context.p1Base))).toBeTrue();
                expect(bases.wasHealedThisPhase(cardStates.getIdentity(context.p2Base))).toBeFalse();
            });
        });

        describe('An upgrade', function () {
            it('says whether it can attach to the copy a reference names', async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        hand: ['jedi-lightsaber'],
                        groundArena: ['wampa'],
                        spaceArena: ['green-squadron-awing']
                    }
                });

                const { context } = contextRef;
                const cardStates: ICardStateGetter = context.game.cardStates;
                const abilityContext = context.game.getFrameworkContext(context.player1.player);

                // Jedi Lightsaber attaches to a non-Vehicle unit.
                expect(context.jediLightsaber.canAttach(cardStates.getIdentity(context.wampa), abilityContext)).toBeTrue();
                expect(context.jediLightsaber.canAttach(cardStates.getIdentity(context.greenSquadronAwing), abilityContext)).toBeFalse();

                // Wampa leaves play and comes back as a new copy. A reference to the copy that left names no
                // card the upgrade could attach to.
                const beforeLeaving = cardStates.getIdentity(context.wampa);
                context.player1.moveCard(context.wampa, 'discard');
                context.player1.moveCard(context.wampa, 'groundArena');
                expect(context.jediLightsaber.canAttach(cardStates.getIdentity(context.wampa), abilityContext)).toBeTrue();
                expect(() => context.jediLightsaber.canAttach(beforeLeaving, abilityContext)).toThrowError(/earlier copy/);
            });
        });
    });
});
