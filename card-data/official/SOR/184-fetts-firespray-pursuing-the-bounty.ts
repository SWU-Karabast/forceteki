// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0a4d321da5f232f2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4300219753',
    title: 'Fett\'s Firespray',
    subtitle: 'Pursuing the Bounty',
    translatedTitles: { de: 'Fetts Firespray', es: 'Firespray de Fett', fr: 'Firespray de Fett', it: 'Firespray di Fett' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: If you control Boba Fett or Jango Fett (as a leader or unit), ready this unit.\nAction [2 resources]: Exhaust a non-Cunning unit.',
    printings: [
        { set: 'SOR', number: 184 },
    ],
});
