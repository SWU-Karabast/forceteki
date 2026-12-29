// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7bea6950f62b1786
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1320229479',
    title: 'Multi-Troop Transport',
    translatedTitles: { de: 'Multi-Truppen-Transporter', es: 'Transporte de tropas', fr: 'Transport Multi-Troupes', it: 'Trasporto Multi-Truppa' },
    type: 'unit',
    cost: 7,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['separatist', 'tank', 'vehicle'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nOn Attack: Create a Battle Droid token.',
    printings: [
        { set: 'TWI', number: 66 },
    ],
});
