// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7b4378a43e717af1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0074718689',
    title: 'Restored ARC-170',
    translatedTitles: { de: 'Restaurierter ARC-170', es: 'ARC-170 restaurado', fr: 'ARC-170 Restauré', it: 'ARC-170 Restaurato' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'SOR', number: 44 },
    ],
});
