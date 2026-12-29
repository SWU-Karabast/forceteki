// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2b804fe52e5f5518
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7241924417',
    title: 'Nubian Star Skiff',
    translatedTitles: { de: 'Nubian-Sternenskiff', es: 'Esquife estelar Nubian', fr: 'Esquif Stellaire Nubienne', it: 'Skiff Stellare Nubiano' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['command'],
    traits: ['naboo', 'transport', 'vehicle'],
    keywords: ['restore'],
    text: 'While you control an Official unit, this unit gains Restore 2. (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'SEC', number: 116 },
    ],
});
