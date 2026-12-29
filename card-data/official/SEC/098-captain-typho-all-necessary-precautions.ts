// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 21ad57f359bd00f9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8088607505',
    title: 'Captain Typho',
    subtitle: 'All Necessary Precautions',
    translatedTitles: { es: 'Capitán Typho', fr: 'Capitaine Typho', it: 'Capitano Typho' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['naboo', 'republic', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel\nOn Defense: You may disclose Command Heroism. If you do, heal 1 damage from your base.',
    printings: [
        { set: 'SEC', number: 98 },
    ],
});
