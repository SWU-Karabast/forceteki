// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1eb54a2fa0c4b8c1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1409067163',
    title: 'Imperial Commandos',
    translatedTitles: { de: 'Imperiale Kommandosoldaten', es: 'Comandos imperiales', fr: 'Commandos Impériaux', it: 'Commando Imperiali' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['clone', 'imperial', 'trooper'],
    keywords: [],
    text: 'When Played: You may defeat a non-leader unit with 4 or less power.',
    printings: [
        { set: 'HMW', number: 68 },
    ],
});
