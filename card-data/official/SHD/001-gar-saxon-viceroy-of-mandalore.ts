// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ddcfb7c95fdcf7d7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9794215464',
    title: 'Gar Saxon',
    subtitle: 'Viceroy of Mandalore',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'mandalorian', 'official'],
    keywords: [],
    text: 'Each friendly upgraded unit gets +1/+0.',
    deployBox: 'Each friendly upgraded unit gets +1/+0 and gains: “When Defeated: You may return an upgrade that was attached to this unit to its owner\'s hand.”',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 1 },
    ],
});
