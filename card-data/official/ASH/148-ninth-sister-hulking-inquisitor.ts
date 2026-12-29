// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8b4bb89c8f5a5dd5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7852298661',
    title: 'Ninth Sister',
    subtitle: 'Hulking Inquisitor',
    translatedTitles: { de: 'Neunte Schwester', es: 'La Novena Hermana', fr: 'La Neuvième Sœur', it: 'Nona Sorella' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 8,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nWhen Played: An opponent discards a card from their hand. You may deal damage equal to its cost divided as you choose among any number of units.',
    printings: [
        { set: 'ASH', number: 148 },
    ],
});
