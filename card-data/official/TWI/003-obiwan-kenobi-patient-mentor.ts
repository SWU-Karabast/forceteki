// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b0416d07586a4635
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
    deployBox: 'Sentinel (Units in this arena can’t attack your non-Sentinel units or your base.)\nOn Attack: Heal 1 damage from a unit. If you do, deal 1 damage to a different unit.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'TWI', number: 3 },
    ],
});
