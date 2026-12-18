// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fc06cf51915a723e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8487171598',
    title: 'Asajj Ventress',
    subtitle: 'No Time For Regret',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['force', 'night'],
    keywords: ['raid', 'restore'],
    text: 'Action [Exhaust]: Attack with a unit. For this attack, replace any Raid it has or gains with Restore, or vice versa.',
    deployBox: 'Restore 2\nAction: Attack with a unit. For this attack, replace any Raid it has or gains with Restore, or vice versa.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 1 },
    ],
});
