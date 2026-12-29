// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fe2391e4e189b86e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2711104544',
    title: 'Guerilla Soldier',
    translatedTitles: { de: 'Guerilla-Kämpfer', es: 'Guerrillero', fr: 'Guérillero', it: 'Soldato Guerrigliero' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['fringe', 'trooper', 'twi\'lek'],
    keywords: [],
    text: 'When Played: Deal 3 indirect damage to a player. If a base is damaged this way, ready this unit. (That player assigns 3 unpreventable damage among their base and units.)',
    printings: [
        { set: 'JTL', number: 218 },
    ],
});
