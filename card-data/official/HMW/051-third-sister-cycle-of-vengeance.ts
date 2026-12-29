// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fd7d4bc09f29bf53
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6355999082',
    title: 'Third Sister',
    subtitle: 'Cycle of Vengeance',
    translatedTitles: { de: 'Dritte Schwester', es: 'La Tercera Hermana', fr: 'La Troisième Sœur', it: 'Terza Sorella' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 6,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'cunning', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played: You may deal 2 damage to a unit. If you do, that unit\'s controller may deal 3 damage to a unit. If they do, that unit\'s controller may deal 4 damage to a unit.',
    printings: [
        { set: 'HMW', number: 51 },
    ],
});
