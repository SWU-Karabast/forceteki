// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 588f3d8391574ed4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0973431077',
    title: 'Ewok Warrior',
    translatedTitles: { de: 'Ewok-Krieger', es: 'Guerrero ewok', fr: 'Guerrier Ewok', it: 'Guerriero Ewok' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['ewok'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'ASH', number: 166 },
    ],
});
