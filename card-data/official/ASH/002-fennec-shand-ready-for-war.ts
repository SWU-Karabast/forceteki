// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9c691af6aa43f056
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8844391252',
    title: 'Fennec Shand',
    subtitle: 'Ready for War',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'cunning'],
    traits: ['underworld'],
    keywords: ['saboteur'],
    text: 'Action [1 resource, Exhaust, exhaust a friendly unit]: Play a unit from your hand (paying its cost). It enters play ready.',
    deployBox: 'Saboteur\nAction [1 resource, exhaust a friendly unit]: Play a unit from your hand. It enters play ready.',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 2 },
    ],
});
