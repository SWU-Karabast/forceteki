// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8415bc89e34267ec
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8613908567',
    title: 'Senate Warden',
    translatedTitles: { de: 'Senatswache', es: 'Guardia del Senado', fr: 'Gardien du Sénat', it: 'Guardia del Senato' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['republic', 'trooper'],
    keywords: [],
    text: 'When Defeated: You may disclose Vigilance (reveal a card from your hand with this aspect icon). If you do, give an Experience token to a unit.',
    printings: [
        { set: 'SEC', number: 59 },
    ],
});
