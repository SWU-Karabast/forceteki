// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 295be95bed5d2533
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8695231257',
    title: 'Alderaanian Envoys',
    translatedTitles: { de: 'Gesandte von Alderaan', es: 'Enviados alderaanos', fr: 'Émissaires Alderaaniens', it: 'Delegati Alderaaniani' },
    type: 'unit',
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['official', 'republic'],
    keywords: ['restore'],
    text: 'Restore 3 (When this unit attacks, heal 3 damage from your base.)',
    printings: [
        { set: 'SEC', number: 66 },
    ],
});
