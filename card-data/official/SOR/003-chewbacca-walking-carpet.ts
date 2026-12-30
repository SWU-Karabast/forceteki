// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 159d73bb0531f72d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3572356139',
    title: 'Chewbacca',
    subtitle: 'Walking Carpet',
    type: 'leader',
    unique: true,
    cost: 7,
    power: 2,
    hp: 9,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['underworld', 'wookiee'],
    keywords: ['grit', 'sentinel'],
    text: 'Action [Exhaust]: Play a unit that costs 3 or less from your hand (paying its cost). It gains Sentinel for this phase.',
    deployBox: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nGrit (This unit gets +1/+0 for each damage on it.)',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 3 },
    ],
});
