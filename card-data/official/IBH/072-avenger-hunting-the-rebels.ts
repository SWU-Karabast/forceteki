// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7ac9ac4add8b6253
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4184803715',
    title: 'Avenger',
    subtitle: 'Hunting the Rebels',
    translatedTitles: { es: 'Vengador' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 8,
    hp: 6,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: [],
    text: 'When Played: Deal 1 damage to each other unit (including friendly units).',
    printings: [
        { set: 'IBH', number: 72 },
        { set: 'IC27', number: 28 },
    ],
});
