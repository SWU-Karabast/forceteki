// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 020df8a168609745
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1331072968',
    title: 'Consortium StarViper',
    translatedTitles: { de: 'StarViper des Konsortiums', es: 'Víbora Estelar del Consorcio', fr: 'StarViper du Consortium', it: 'StarViper del Consorzio' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'fringe', 'vehicle'],
    keywords: ['restore'],
    text: 'While you have the initiative, this unit gains Restore 2. (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'ASH', number: 122 },
    ],
});
