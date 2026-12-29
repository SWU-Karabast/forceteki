// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f23f6fea8397f6db
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0334778925',
    title: 'Home One',
    subtitle: 'Heart of the Fleet',
    type: 'unit',
    unique: true,
    cost: 8,
    power: 7,
    hp: 10,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Heal all damage from each friendly unit.',
    printings: [
        { set: 'ASH', number: 65 },
    ],
});
