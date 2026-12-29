// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9724413a4cf668fd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0148750669',
    title: 'Dragonboat Freighter',
    translatedTitles: { de: 'Drachenboot-Frachter', es: 'Carguero clase Draconauta', fr: 'Cargo Dragonboat', it: 'Fregata Dragonboat' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: You may give a Weakness token to a unit. If it\'s a Cunning unit, exhaust it.',
    printings: [
        { set: 'HMW', number: 231 },
    ],
});
