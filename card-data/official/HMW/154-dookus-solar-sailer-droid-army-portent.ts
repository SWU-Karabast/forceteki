// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 351060845d8a1496
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4824728633',
    title: 'Dooku\'s Solar Sailer',
    subtitle: 'Droid Army Portent',
    translatedTitles: { de: 'Dookus Solarsegler', es: 'Velero solar de Dooku', fr: 'Voilier Solaire de Dooku', it: 'Veliero Solare di Dooku' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: If you control a unit that costs 1 or less, each opponent discards a card from their hand.',
    printings: [
        { set: 'HMW', number: 154 },
    ],
});
