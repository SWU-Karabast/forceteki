// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 68f38e9b41cdf473
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8954587682',
    title: 'Superlaser Technician',
    translatedTitles: { de: 'Superlaser-Techniker', es: 'Operario de superláser', fr: 'Technicien du Superlaser', it: 'Tecnico del Superlaser' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial'],
    keywords: [],
    text: 'When Defeated: You may resource this unit and ready it.',
    printings: [
        { set: 'SOR', number: 83 },
        { set: 'SHD', number: 85 },
    ],
});
