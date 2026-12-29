// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 62c5a0b7370cfb12
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1036406563',
    title: 'Creditor\'s Claim',
    translatedTitles: { de: 'Kreditrückforderung', es: 'Reclamación de acreedor', fr: 'Droits du Créancier', it: 'Reclamo dei Creditori' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['vigilance', 'villainy'],
    traits: ['supply'],
    keywords: [],
    text: 'Attached unit gains: “When Defeated: You may defeat a unit with 3 or less remaining HP.”',
    printings: [
        { set: 'SEC', number: 39 },
    ],
});
