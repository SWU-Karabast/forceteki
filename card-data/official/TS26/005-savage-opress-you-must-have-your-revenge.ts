// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 94da1cc07d83171d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4061486636',
    title: 'Savage Opress',
    subtitle: 'You Must Have Your Revenge',
    type: 'leader',
    unique: true,
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'underworld'],
    keywords: ['overwhelm', 'raid'],
    text: 'Each friendly unit with the most power among friendly units gains Overwhelm. (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    deployBox: 'Raid 3 (This unit gets +3/+0 while attacking.)\nOverwhelm\nEach other friendly unit gains Overwhelm.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'TS26', number: 5 },
    ],
});
