// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ce75eb189f163b43
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7416439679',
    title: 'Count Dooku',
    subtitle: 'Offering Aid',
    translatedTitles: { es: 'Conde Dooku', fr: 'Comte Dooku', it: 'Conte Dooku' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['force', 'official', 'separatist', 'sith'],
    keywords: ['restore'],
    text: 'Action [Exhaust]: Choose 2 players. They each heal 1 damage from their base and create a Battle Droid token.',
    deployBox: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)\nOn Attack: Create 2 Battle Droid tokens.',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 1 },
    ],
});
