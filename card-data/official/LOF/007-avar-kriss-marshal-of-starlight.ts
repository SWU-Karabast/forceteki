// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b345a6429b1045de
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0092239541',
    title: 'Avar Kriss',
    subtitle: 'Marshal of Starlight',
    type: 'leader',
    unique: true,
    cost: 9,
    power: 4,
    hp: 10,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi', 'republic'],
    keywords: ['overwhelm'],
    text: 'Action [Exhaust]: The Force is with you (create your Force token).',
    deployBox: 'While the Force is with you, this unit gets +4/+0 and gains Overwhelm.',
    epicAction: 'Epic Action: If the number of resources you control plus the number of times you used the Force this phase is 9 or more, deploy this leader.',
    printings: [
        { set: 'LOF', number: 7 },
    ],
});
