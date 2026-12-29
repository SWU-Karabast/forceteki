// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7c5e6d5399da4640
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0637436414',
    title: 'Domesticated Loth-Cat',
    translatedTitles: { de: 'Zahme Loth-Katze', es: 'Gato de Lothal doméstico', fr: 'Loth-Chat Domestiqué', it: 'Loth-Gatto Addomesticato' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: ['ambush', 'support'],
    text: 'Enemy units lose Ambush and Support.',
    printings: [
        { set: 'ASH', number: 68 },
    ],
});
