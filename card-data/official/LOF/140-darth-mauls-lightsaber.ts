// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f41a756fa1278d15
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2167393423',
    title: 'Darth Maul\'s Lightsaber',
    type: 'upgrade',
    unique: true,
    cost: 3,
    power: 4,
    hp: 2,
    aspects: ['aggression', 'villainy'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['overwhelm'],
    text: 'Attach to a friendly non-Vehicle unit.\nWhen Played: If attached unit is Darth Maul, you may attack with him. For this attack, he gains Overwhelm and can\'t attack bases.',
    printings: [
        { set: 'LOF', number: 140 },
    ],
});
