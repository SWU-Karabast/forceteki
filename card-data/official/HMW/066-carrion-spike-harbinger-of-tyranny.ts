// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b5d52fcfa235cc43
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0973986542',
    title: 'Carrion Spike',
    subtitle: 'Harbinger of Tyranny',
    translatedTitles: { de: 'Aasdorn', es: 'Punta Carroña', fr: 'Pic de la Charogne' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['restore', 'shielded'],
    text: 'Shielded\nFor each upgrade on your base, this unit gets +1/+0 and gains Restore 1.',
    printings: [
        { set: 'HMW', number: 66 },
    ],
});
