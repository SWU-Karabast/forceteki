// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 026aa8930cdcb780
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8625547336',
    title: 'Director Krennic',
    subtitle: 'I Lose Nothing But Time',
    translatedTitles: { de: 'Direktor Krennic', fr: 'Directeur Krennic', it: 'Direttore Krennic' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 8,
    hp: 10,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['sentinel'],
    text: 'Sentinel\nOn Defense: Discard a card from your deck. If it\'s a unit, you may return it to your hand.',
    printings: [
        { set: 'SEC', number: 90 },
    ],
});
