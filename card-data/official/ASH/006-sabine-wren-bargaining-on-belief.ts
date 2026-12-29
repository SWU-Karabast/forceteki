// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 17d2fe18977d4d7c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6706120928',
    title: 'Sabine Wren',
    subtitle: 'Bargaining on Belief',
    type: 'leader',
    unique: true,
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['jedi', 'mandalorian', 'spectre'],
    keywords: ['shielded'],
    text: 'Action [Exhaust]: An opponent gives 2 Advantage tokens to a unit they control. If they do, the next unit you play this phase gains Shielded for this phase. (When you play that unit, give a Shield token to it.)',
    deployBox: 'On Attack: The next unit you play this phase gains Shielded for this phase.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'ASH', number: 6 },
    ],
});
