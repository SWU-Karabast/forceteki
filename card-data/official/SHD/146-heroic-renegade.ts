// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 235da73f1ec792b1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9195624101',
    title: 'Heroic Renegade',
    translatedTitles: { de: 'Heldenhafter Abtrünniger', es: 'Renegado heroico', fr: 'Renégat Héroïque', it: 'Disertore Eroico' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['underworld'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'SHD', number: 146 },
    ],
});
