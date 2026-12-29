// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b61e851d9b6497eb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0256267292',
    title: 'Benthic "Two Tubes"',
    subtitle: 'Partisan Lieutenant',
    translatedTitles: { de: 'Benthic „Two Tubes“', es: 'Benthic «Dos Tubos»', fr: 'Benthic “Deux-Tubes”', it: 'Benthic “Due Tubi”' },
    type: 'unit',
    unique: true,
    cost: 1,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['rebel', 'trooper'],
    keywords: ['raid'],
    text: 'On Attack: Another friendly Aggression unit gains Raid 2 for this phase. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'SOR', number: 156 },
    ],
});
