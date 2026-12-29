// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 052bdde2ddb6afea
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4401214542',
    title: 'Mark My Words',
    translatedTitles: { de: 'Hör gut zu', es: 'Presta atención', fr: 'Écoute-Moi Bien', it: 'Ricordati le Mie Parole' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['learned'],
    keywords: ['overwhelm'],
    text: 'Attach to a damaged unit.\nAttached unit gains Overwhelm. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'ASH', number: 181 },
    ],
});
