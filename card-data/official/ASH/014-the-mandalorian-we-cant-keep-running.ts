// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f88b638ef24dd8cf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8802018613',
    title: 'The Mandalorian',
    subtitle: 'We Can\'t Keep Running',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['mandalorian'],
    keywords: ['support'],
    text: 'When you take the initiative: You may pay 1 resource. If you do, draw a card.',
    deployBox: 'Support (When you deploy this leader, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: If you have the initiative, you may draw a card.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 14 },
    ],
});
