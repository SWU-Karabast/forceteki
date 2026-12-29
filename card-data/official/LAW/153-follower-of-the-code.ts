// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 69d11a476c5cf22b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2830421696',
    title: 'Follower of the Code',
    translatedTitles: { de: 'Anhänger des Kodex', es: 'Seguidor del Código', fr: 'Adepte du Code', it: 'Seguace del Codice' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['bounty hunter', 'droid'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LAW', number: 153 },
    ],
});
