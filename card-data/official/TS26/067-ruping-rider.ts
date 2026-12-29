// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a14118cff398ca65
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8348671116',
    title: 'Ruping Rider',
    translatedTitles: { de: 'Ruping-Reiter', es: 'Jinete de ruping', fr: 'Chevaucheur de Ruping', it: 'Cavalcatore di Ruping' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature', 'trooper'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: If your base has 15 or more damage on it, deal 2 damage to a base.',
    printings: [
        { set: 'TS26', number: 67 },
    ],
});
