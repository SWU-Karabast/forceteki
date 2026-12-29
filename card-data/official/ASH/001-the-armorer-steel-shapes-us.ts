// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 33a3e027cfec1ad6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5191367506',
    title: 'The Armorer',
    subtitle: 'Steel Shapes Us',
    translatedTitles: { de: 'Die Waffenmeisterin', es: 'La Armera', fr: 'L\'Armurière', it: 'Armaiola' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'vigilance'],
    traits: ['mandalorian'],
    keywords: [],
    text: 'Action [Exhaust]: Play an upgrade from your resources on a unit that entered play this phase (paying its cost). If you do, resource the top card of your deck.',
    deployBox: 'When Attack Ends: You may play an upgrade from your resources on a friendly unit. If you do, resource the top card of your deck.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 1 },
    ],
});
