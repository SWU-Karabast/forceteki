// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d8c79c3dfdc676ab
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
    text: 'Action [exhaust]: Play a unit that costs 3 or less from your hand (paying its cost). It gains Sentinel for this phase.',
    deployBox: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\n\nGrit (This unit gains +1/+0 for each damage on it.)',
    epicAction: 'Epic Action: If you control 7 or more resources, deploy this leader.',
    printings: [
        { set: 'SOR', number: 3 },
    ],
});
