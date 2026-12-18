// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 61c289abe547378e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3331025130',
    title: 'Sabine\'s Lightsaber',
    subtitle: 'Not Alone',
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 2,
    hp: 2,
    aspects: ['command', 'heroism'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['restore'],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is Sabine Wren or a Force unit, it gains Restore 2.',
    printings: [
        { set: 'ASH', number: 114 },
    ],
});
