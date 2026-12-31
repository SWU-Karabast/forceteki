// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1bf8eb7fdb34fffe
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2784756758',
    title: 'Obi-Wan Kenobi',
    subtitle: 'Patient Mentor',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['sentinel'],
    text: 'Action [Exhaust]: Heal 1 damage from a unit.',
    deployBox: 'Sentinel(Enemy units in this arena must attack a Sentinel when they attack you.)\nOn Attack: Heal 1 damage from a unit. If you do, deal 1 damage to another unit.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 3 },
    ],
});
