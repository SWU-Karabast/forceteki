// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9d0b84dd9eb367bf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5193918770',
    title: 'Mace Windu',
    subtitle: 'Here With Backup',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['restore'],
    text: 'Action [1 resource, Exhaust]: Attack with a unit. It gains Restore 2 for this attack. (When it attacks, heal 2 damage from your base.)',
    deployBox: 'Restore 2\nWhen Deployed: Resource the top card of your deck.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'IC27', number: 4 },
    ],
});
