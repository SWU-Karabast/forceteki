// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 409f40d89da78bfb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8902247163',
    title: 'Sando Aqua Monster',
    translatedTitles: { de: 'Sando-Aqua-Monster', es: 'Monstruo acuático sando', fr: 'Monstre Aquatique Sando', it: 'Mostro Marino Sando' },
    type: 'unit',
    cost: 8,
    power: 5,
    hp: 9,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: ['grit'],
    text: 'Grit\nWhen Played: If you control a Naboo base, you may defeat any number of ground units with combined power equal to or less than this unit\'s power. Deal damage to this unit equal to the combined power of the defeated units.',
    printings: [
        { set: 'HMW', number: 94 },
    ],
});
