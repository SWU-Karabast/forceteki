import { Trait } from '../../server/game/core/Constants';

/** Lists of card and trait names are in the language of the player choosing from them. Everything else stays in English. */
describe('Card language', function() {
    integration(function(contextRef) {
        describe('when a player names a card', function() {
            beforeEach(async function () {
                await contextRef.setupTestAsync({
                    phase: 'action',
                    player1: {
                        cardLanguage: 'fr',
                        hand: ['regional-governor'],
                        groundArena: ['wampa'],
                    },
                    player2: {
                        hand: ['regional-governor', 'vanquish', 'open-fire'],
                        hasInitiative: true,
                    }
                });
            });

            it('should list the names in their language and apply the ability to the card they chose', function() {
                const { context } = contextRef;
                const regionalGovernor = context.player1.findCardByName('regional-governor');

                context.player2.passAction();
                context.player1.clickCard(regionalGovernor);

                const options = context.player1.currentPrompt().dropdownListOptions;
                expect(options).toContain('Triompher');
                expect(options).not.toContain('Vanquish');
                expect(options.length).toBe(context.getPlayableCardTitles().length);

                context.player1.chooseListOption('Triompher');
                expect(context.getChatLogs(2)).toContain('player1 names Vanquish using Regional Governor');
                expect(context.vanquish).not.toHaveAvailableActionWhenClickedBy(context.player2);
                expect(context.openFire).toHaveAvailableActionWhenClickedBy(context.player2);
                context.player2.clickCard(context.wampa);
            });

            it('should list the names in English for an opponent who has not chosen a language', function() {
                const { context } = contextRef;

                context.player2.clickCard(context.player2.findCardByName('regional-governor'));
                expect(context.player2).toHaveExactDropdownListOptions(context.getPlayableCardTitles());

                context.player2.chooseListOption('Vanquish');
            });
        });

        it('should list trait names in the player\'s language and apply the ability to the trait they chose', async function() {
            await contextRef.setupTestAsync({
                phase: 'action',
                player1: {
                    cardLanguage: 'fr',
                    groundArena: ['the-first-legion#vaders-fist'],
                },
                player2: {
                    groundArena: ['snowtrooper-lieutenant'],
                }
            });
            const { context } = contextRef;

            context.player1.clickCard(context.theFirstLegion);
            context.player1.clickCard(context.p2Base);

            const options = context.player1.currentPrompt().dropdownListOptions;
            expect(options.length).toBe(context.getTraitNames().length);
            expect(options).not.toContain('Trooper');

            // sorted as French is, where an accent does not move a letter to the end of the alphabet
            expect(options.slice(options.indexOf('Endor'), options.indexOf('Ewok') + 1)).toEqual(['Endor', 'Étoile Noire', 'Ewok']);

            context.player1.chooseListOption('Soldat');
            expect(context.getChatLogs(5)).toContain('player1 names Trooper using The First Legion');
            expect(context.snowtrooperLieutenant.hasSomeTrait(Trait.Trooper)).toBeFalse();
            expect(context.snowtrooperLieutenant.hasSomeTrait(Trait.Imperial)).toBeTrue();
        });
    });
});
