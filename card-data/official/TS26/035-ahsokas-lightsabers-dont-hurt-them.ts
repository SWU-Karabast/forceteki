// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c411cfd06ea31c75
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6723800914',
    title: 'Ahsoka\'s Lightsabers',
    subtitle: 'Don\'t Hurt Them',
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 2,
    hp: 3,
    aspects: ['cunning', 'heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: “On Attack/When Defeated: You may give a Shield token to an enemy unit. If you do, the next event you play this phase costs 2 resources less.”',
    printings: [
        { set: 'TS26', number: 35 },
    ],
});
