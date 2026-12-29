// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dfa3456e7c5319cd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4599464590',
    title: 'Rugged Survivors',
    translatedTitles: { de: 'Hartgesottene Überlebenskünstler', es: 'Supervivientes curtidos', fr: 'Survivants Endurcis', it: 'Sopravvissuti Veterani' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nOn Attack: If you control a leader unit, you may draw a card.',
    printings: [
        { set: 'SOR', number: 67 },
    ],
});
