// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 52f32e4893d318aa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3475471540',
    title: 'Cassian Andor',
    subtitle: 'Threading the Eye',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['pilot', 'rebel'],
    keywords: ['piloting'],
    pilotText: 'Piloting [2 resources Vigilance Heroism] (You may play this as an upgrade on a friendly Vehicle without a Pilot.)\nAttached unit gains: “On Attack: Discard a card from the defending player\'s deck. If that card costs 3 or less, draw a card.”',
    printings: [
        { set: 'JTL', number: 48 },
    ],
});
