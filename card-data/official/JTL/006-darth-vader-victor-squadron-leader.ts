// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4bc4f0cc50cf47d8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7661383869',
    title: 'Darth Vader',
    subtitle: 'Victor Squadron Leader',
    translatedTitles: { fr: 'Dark Vador' },
    type: 'leader',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'pilot', 'sith'],
    keywords: [],
    text: 'Action [Exhaust]: If you attacked with a non-token Vehicle unit this phase, create a TIE Fighter token.',
    deployBox: 'Attached unit is a leader unit.\nWhen deployed as an upgrade: Create 2 TIE Fighter tokens.',
    epicAction: 'Epic Action: If you control 6 or more resources, choose one:\nDeploy this leader.\nDeploy this leader as an upgrade on a friendly Vehicle unit without a Pilot on it.',
    printings: [
        { set: 'JTL', number: 6 },
    ],
});
