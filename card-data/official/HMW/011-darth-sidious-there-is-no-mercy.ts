// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d6c6e221b06d571c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9117601313',
    title: 'Darth Sidious',
    subtitle: 'There Is No Mercy',
    translatedTitles: { fr: 'Dark Sidious' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'sith'],
    keywords: ['hidden'],
    text: 'When you deal 4 or more damage to a unit or base: You may exhaust this leader. If you do, deal 1 damage to a different unit or base.',
    deployBox: 'Hidden (This unit can\'t be attacked if he was deployed this phase.)\nWhen you deal 4 or more damage to a unit or base: You may deal 1 damage to a different unit or base.',
    epicAction: 'Epic Action: If you control 6 or more resources, deploy this leader.',
    printings: [
        { set: 'HMW', number: 11 },
    ],
});
