// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 850a34d5e4b0fa6d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1611702639',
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
        { set: 'SOR', number: 112 },
    ],
});
