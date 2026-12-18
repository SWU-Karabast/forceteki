// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 323e2f81802ee204
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6263178121',
    title: 'Kylo Ren',
    subtitle: 'Killing the Past',
    type: 'unit',
    unique: true,
    cost: 6,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['first order', 'force'],
    keywords: [],
    text: 'While playing this unit, ignore his Villainy aspect penalty if you control Rey.\nOn Attack: Give a unit +2/+0 for this phase. If it\'s a non-Villainy unit, also give an Experience token to it.',
    printings: [
        { set: 'SHD', number: 141 },
    ],
});
