// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1aa9e3f0ae6b34d3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8268973927',
    title: 'The Darksaber',
    subtitle: 'Only the Strongest Shall Rule',
    type: 'upgrade',
    unique: true,
    cost: 4,
    power: 2,
    hp: 2,
    aspects: ['aggression', 'command', 'villainy'],
    traits: ['item', 'mandalorian', 'weapon'],
    keywords: ['sentinel'],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains Sentinel.\nWhen Played: If there are 4 or more different keywords among friendly units, ready attached unit.',
    printings: [
        { set: 'TS26', number: 22 },
    ],
});
