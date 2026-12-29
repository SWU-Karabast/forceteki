// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2705ce84297fba8f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0216922902',
    title: 'The Zillo Beast',
    subtitle: 'Awoken From The Depths',
    translatedTitles: { de: 'Das Zillo-Biest', es: 'La bestia zillo', fr: 'La Bête de Zillo', it: 'Bestia Zillo' },
    type: 'unit',
    unique: true,
    cost: 9,
    power: 10,
    hp: 10,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['creature'],
    keywords: [],
    text: 'When Played: Give each enemy ground unit –5/–0 for this phase.\nWhen the regroup phase starts: Heal 5 damage from this unit.',
    printings: [
        { set: 'TWI', number: 67 },
    ],
});
