// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c2590f279770accb
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3127897445',
    title: 'Maz Kanata',
    subtitle: 'Eclectic Pirate Queen',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'cunning'],
    traits: ['underworld'],
    keywords: ['hidden'],
    text: 'Action [Exhaust]: Play a Fringe or Underworld unit from your hand. It costs 1 resource less. Give a Weakness token to it.',
    deployBox: 'Hidden (This unit can\'t be attacked if she was deployed this phase.)\nAction: Play a Fringe or Underworld unit from your hand. It costs 1 resource less. Give a Weakness token to it.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 2 },
    ],
});
