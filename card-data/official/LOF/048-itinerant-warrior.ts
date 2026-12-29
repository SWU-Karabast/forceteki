// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6d5d5c7a9d553094
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7323186775',
    title: 'Itinerant Warrior',
    translatedTitles: { de: 'Reisende Kriegerin', es: 'Guerrera errante', fr: 'Guerrière Itinérante', it: 'Guerriera Itinerante' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nWhen Played: You may use the Force (lose your Force token). If you do, heal 3 damage from a base.',
    printings: [
        { set: 'LOF', number: 48 },
    ],
});
