// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9871e11bc33fc09d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7924461681',
    title: 'Leia Organa',
    subtitle: 'Pilots, To Your Stations',
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nWhen Played: You may attack with a Pilot unit or a unit with a Pilot on it. It gets +1/+0 and gains Restore 1 for this attack.',
    printings: [
        { set: 'JTL', number: 97 },
    ],
});
