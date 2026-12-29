// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 47c9a474e4237666
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9623555910',
    title: 'Interrogation Droid',
    translatedTitles: { de: 'Verhördroide', es: 'Droide interrogador', fr: 'Droïde d\'Interrogatoire', it: 'Droide da Interrogatorio' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'ground',
    aspects: ['aggression', 'cunning', 'villainy'],
    traits: ['droid', 'imperial'],
    keywords: [],
    text: 'When Played: Exhaust an enemy unit. If you do and that unit costs 3 or less, its controller discards a card from their hand.',
    printings: [
        { set: 'LAW', number: 75 },
    ],
});
