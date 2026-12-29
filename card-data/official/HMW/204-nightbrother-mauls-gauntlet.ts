// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 33686e473a5d06fc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3863446149',
    title: 'Nightbrother',
    subtitle: 'Maul\'s Gauntlet',
    translatedTitles: { es: 'Hermano de la Noche' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 6,
    hp: 7,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['transport', 'vehicle'],
    keywords: [],
    text: 'When Played: You may play a unit from your discard pile. It costs 3 resources less and enters play ready. At the start of the next regroup phase, defeat it.',
    printings: [
        { set: 'HMW', number: 204 },
    ],
});
