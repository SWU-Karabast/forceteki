// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 48f804f271be0248
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3514010297',
    title: 'Mandalorian Armor',
    translatedTitles: { de: 'Mandalorianische Rüstung', es: 'Armadura mandaloriana', fr: 'Armure Mandalorienne', it: 'Armatura Mandaloriana' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['vigilance'],
    traits: ['armor', 'item'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nWhen Played: If attached unit is a Mandalorian, give a Shield token to it.',
    printings: [
        { set: 'SHD', number: 73 },
    ],
});
