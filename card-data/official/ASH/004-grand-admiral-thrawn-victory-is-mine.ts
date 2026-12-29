// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4beb9476949b1af5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1997690465',
    title: 'Grand Admiral Thrawn',
    subtitle: 'Victory is Mine',
    type: 'leader',
    unique: true,
    cost: 8,
    power: 5,
    hp: 8,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['restore'],
    text: 'Action [Exhaust]: Attack with a unit. It gains Restore 2 for this attack if you control the same number of units as the defending player.',
    deployBox: 'Restore 2\nOn Attack: If you control more units than the defending player, you may defeat a non-leader unit they control.',
    epicAction: 'Epic Action: If you control 8 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 4 },
    ],
});
