// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 16ba01133ffd89d1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9349017358',
    title: 'C-3P0',
    subtitle: 'Die, Jedi Dogs!',
    translatedTitles: { de: 'C-3PO' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'vigilance'],
    traits: ['droid'],
    keywords: [],
    text: 'When Played: An opponent takes control of this unit.\nAction [Exhaust]: Deal damage equal to this unit\'s power to another ground unit. Only opponents may use this ability.',
    printings: [
        { set: 'TS26', number: 15 },
    ],
});
