// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0ff2acbadf002d9c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8297084135',
    title: 'Blade of Talzin',
    subtitle: 'A Gift of Shadows',
    translatedTitles: { de: 'Talzins Klinge', es: 'Espada de Talzin', fr: 'Lame de Talzin', it: 'Lama di Talzin' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance', 'villainy'],
    traits: ['item', 'night', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhen Defeated: If this upgrade was on a friendly Night unit, return this upgrade from your discard pile to your hand.',
    printings: [
        { set: 'ASH', number: 55 },
    ],
});
