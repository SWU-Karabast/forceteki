// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 45c64850a0d4de07
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8755852999',
    title: 'General Grievous',
    subtitle: 'Separatist Warlord',
    translatedTitles: { fr: 'Général Grievous', it: 'Generale Grievous' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'separatist'],
    keywords: [],
    text: 'Action [Exhaust]: Play 2 units from your hand (one at a time, paying their costs).',
    deployBox: 'While you control more units than an opponent, this unit gets +3/+0.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 8 },
    ],
});
