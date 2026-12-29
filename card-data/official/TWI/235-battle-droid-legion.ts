// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7bc19abf0dbab305
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1083333786',
    title: 'Battle Droid Legion',
    translatedTitles: { de: 'Kampfdroiden-Legion', es: 'Legión de droides de combate', fr: 'Légion de Droïdes de Combat', it: 'Legione di Droidi da Battaglia' },
    type: 'unit',
    cost: 9,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: ['exploit'],
    text: 'Exploit 2 (While playing this card, defeat up to 2 units you control. This card costs 2 resources less for each unit defeated this way.)\nWhen Defeated: Create 3 Battle Droid tokens.',
    printings: [
        { set: 'TWI', number: 235 },
    ],
});
