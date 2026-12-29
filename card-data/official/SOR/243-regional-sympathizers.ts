// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a0572a4ef0a7ab5b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1081012039',
    title: 'Regional Sympathizers',
    translatedTitles: { de: 'Ortsansässige Sympathisanten', es: 'Simpatizantes regionales', fr: 'Sympathisants Locaux', it: 'Simpatizzanti del Settore' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['rebel'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'SOR', number: 243 },
    ],
});
