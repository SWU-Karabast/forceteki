// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6d727b7d57c6f160
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7414147681',
    title: 'Mother Talzin',
    subtitle: 'The Time Has Come',
    translatedTitles: { de: 'Mutter Talzin', es: 'Madre Talzin', fr: 'Mère Talzin', it: 'Madre Talzin' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'night'],
    keywords: [],
    text: 'When Played: You may play a Villainy unit that costs 4 or less from your discard pile for free. If it\'s not a Night or Undead unit, deal damage equal to its cost to this unit.',
    printings: [
        { set: 'IC27', number: 66 },
    ],
});
