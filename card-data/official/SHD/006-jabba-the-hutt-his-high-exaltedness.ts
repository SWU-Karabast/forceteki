// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d5f66ce026a7242d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0622803599',
    title: 'Jabba the Hutt',
    subtitle: 'His High Exaltedness',
    translatedTitles: { de: 'Jabba der Hutte', es: 'Jabba el Hutt', fr: 'Jabba le Hutt' },
    type: 'leader',
    unique: true,
    cost: 7,
    power: 2,
    hp: 12,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['hutt', 'underworld'],
    keywords: ['bounty'],
    text: 'Action [Exhaust]: Choose a unit. For this phase, it gains: “Bounty — The next unit you play this phase costs 1 resource less.”',
    deployBox: 'When Deployed: Another friendly unit captures an enemy non-leader unit.\nAction [Exhaust]: Choose a unit. For this phase, it gains: “Bounty — The next unit you play this phase costs 2 resources less.”',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SHD', number: 6 },
    ],
});
