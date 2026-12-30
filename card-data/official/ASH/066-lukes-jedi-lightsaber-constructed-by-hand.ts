// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 89c5fa6d5ad152fd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4924242543',
    title: 'Luke\'s Jedi Lightsaber',
    subtitle: 'Constructed by Hand',
    type: 'upgrade',
    unique: true,
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['sentinel'],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is Luke Skywalker, he gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 66 },
    ],
});
