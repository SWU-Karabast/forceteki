// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1d3d18a88eb4de75
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9947579372',
    title: 'Finn',
    subtitle: 'Stand and Fight',
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['resistance'],
    keywords: ['restore', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhile this unit is upgraded, he gains Restore 2. (When he attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'IC27', number: 37 },
    ],
});
