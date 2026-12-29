// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fa95089fd6d1a69f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9307938996',
    title: 'Captain Tarpals',
    subtitle: 'Grand Army Captain',
    translatedTitles: { es: 'Capitán Tarpals', fr: 'Capitaine Tarpals', it: 'Capitano Tarpals' },
    type: 'unit',
    unique: true,
    cost: 1,
    power: 0,
    hp: 2,
    arena: 'ground',
    aspects: ['heroism'],
    traits: ['gungan', 'trooper'],
    keywords: ['raid', 'shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to him.)\nRaid 2 (This unit gets +2/+0 while attacking.)',
    printings: [
        { set: 'HMW', number: 254 },
    ],
});
