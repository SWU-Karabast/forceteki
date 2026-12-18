// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fcb507cafaf1dce7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1104377502',
    title: 'Yoda',
    subtitle: 'Begun, the Clone War Has',
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism', 'vigilance'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['sentinel'],
    text: 'If you control 7 or more resources, this unit costs 2 resources less to play.\nWhen Played/When Defeated: Create a Clone Trooper token and give it Sentinel for this phase.',
    printings: [
        { set: 'TS26', number: 14 },
    ],
});
