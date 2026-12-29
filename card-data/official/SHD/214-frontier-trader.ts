// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 887c5722ccf5e606
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8095362491',
    title: 'Frontier Trader',
    translatedTitles: { de: 'Händler aus dem Grenzgebiet', es: 'Comerciante fronterizo', fr: 'Négociant Frontalier', it: 'Mercante di Frontiera' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['fringe', 'jawa'],
    keywords: [],
    text: 'When Played: You may return a resource you control to its owner\'s hand. If you do, you may resource the top card of your deck.',
    printings: [
        { set: 'SHD', number: 214 },
    ],
});
