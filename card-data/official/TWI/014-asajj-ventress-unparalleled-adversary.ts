// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 203e1c166db051a8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8929774056',
    title: 'Asajj Ventress',
    subtitle: 'Unparalleled Adversary',
    type: 'leader',
    unique: true,
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['force', 'separatist', 'sith'],
    keywords: [],
    text: 'Action [Exhaust]: Attack with a unit. If you played an event this phase, it gets +1/+0 for this attack.',
    deployBox: 'On Attack: If you played an event this phase, this unit gets +1/+0 for this attack and deals combat damage before the defending unit. (If the defending unit is defeated, it deals no combat damage.)',
    epicAction: 'Epic Action: If you control 4 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 14 },
    ],
});
