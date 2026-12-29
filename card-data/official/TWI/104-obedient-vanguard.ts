// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 844976339905a772
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0249398533',
    title: 'Obedient Vanguard',
    translatedTitles: { de: 'Gehorsamer Frontkämpfer', es: 'Vanguardia obediente', fr: 'Avant-Garde Obéissante', it: 'Avanguardia Obbediente' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 1,
    arena: 'ground',
    aspects: ['command'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nWhen Defeated: You may give a Trooper unit +2/+2 for this phase.',
    printings: [
        { set: 'TWI', number: 104 },
    ],
});
