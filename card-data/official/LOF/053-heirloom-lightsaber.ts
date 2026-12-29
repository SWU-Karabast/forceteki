// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4356db46850bd57f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9852723156',
    title: 'Heirloom Lightsaber',
    translatedTitles: { de: 'Geerbtes Lichtschwert', es: 'Sable de luz heredado', fr: 'Sabre Laser Légué', it: 'Spada Laser Ereditata' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['restore'],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is a Force unit, it gains Restore 1. (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LOF', number: 53 },
    ],
});
