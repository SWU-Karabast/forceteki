// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 36f3253512174850
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9852723156',
    title: 'Heirloom Lightsaber',
    type: 'upgrade',
    cost: 2,
    power: 2,
    hp: 2,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['restore'],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is a Force unit, it gains Restore 1. (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LOF', number: 53 },
    ],
});
