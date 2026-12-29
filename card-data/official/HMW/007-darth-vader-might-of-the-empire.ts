// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7ac853e858867de3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0645623807',
    title: 'Darth Vader',
    subtitle: 'Might of the Empire',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'sith'],
    keywords: ['raid'],
    text: 'Friendly units that cost 3 or more gain Raid 1.',
    deployBox: 'Raid 1\nOther friendly units that cost 3 or more gain Raid 1.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 7 },
    ],
});
