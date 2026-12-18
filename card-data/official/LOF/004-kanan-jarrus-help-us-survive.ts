// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9a51a20164a3f01b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8304104587',
    title: 'Kanan Jarrus',
    subtitle: 'Help Us Survive',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'rebel', 'spectre'],
    keywords: ['shielded'],
    text: 'Action [1 resource, Exhaust]: Give a Shield token to a Creature or Spectre unit.',
    deployBox: 'Shielded (When you deploy this leader, give a Shield token to him.)\nWhile you control another Creature or Spectre unit, this unit gets +2/+2.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 4 },
    ],
});
