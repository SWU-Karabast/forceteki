// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7ab22de930ed751d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8426882030',
    title: 'Ryloth Militia',
    translatedTitles: { de: 'Miliz von Ryloth', es: 'Miliciana de Ryloth', fr: 'Milice de Ryloth', it: 'Milizia di Ryloth' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['trooper', 'twi\'lek'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'TWI', number: 108 },
    ],
});
