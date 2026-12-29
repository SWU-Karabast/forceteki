// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a86ab586f4123189
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9839386296',
    title: 'Chewbacca',
    subtitle: 'Hero of Kessel',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['underworld', 'wookiee'],
    keywords: [],
    text: 'Action [1 resource, Exhaust, defeat a friendly resource]: Deal 2 damage to a unit and create a Credit token.',
    deployBox: 'On Attack: You may defeat a friendly resource. If you do, deal 2 damage to a unit and create a Credit token.',
    epicAction: 'Epic Action [4 resources]: Deploy this leader.',
    printings: [
        { set: 'LAW', number: 13 },
    ],
});
