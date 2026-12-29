// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 74ea92339b46d511
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9473986821',
    title: 'Darth Sidious',
    subtitle: 'Under a Cloak of Darkness',
    translatedTitles: { fr: 'Dark Sidious' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'vigilance', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: ['hidden'],
    text: 'Hidden\nEach other friendly Separatist unit gets +1/+0.\nWhen a non-token unit is defeated: Create a Battle Droid token.',
    printings: [
        { set: 'TS26', number: 13 },
    ],
});
