// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 184ad3bdf25fe91e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8560666697',
    title: 'Director Krennic',
    subtitle: 'Aspiring to Authority',
    translatedTitles: { de: 'Direktor Krennic', fr: 'Directeur Krennic', it: 'Direttore Krennic' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 2,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['restore'],
    text: 'Each friendly damaged unit gets +1/+0.',
    deployBox: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\nEach friendly damaged unit gets +1/+0.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 1 },
    ],
});
