// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d4acc51cad859002
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7358789406',
    title: 'Shin Hati',
    subtitle: 'Eager Adversary',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force'],
    keywords: [],
    text: 'When a friendly unit\'s attack ends: You may exhaust this leader. If you do, exhaust a unit that costs less than the amount of combat damage dealt to a base this attack.',
    deployBox: 'When a friendly unit\'s attack ends: You may exhaust a unit that costs less than the amount of combat damage dealt to a base this attack. Use this ability only once each round.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 16 },
    ],
});
