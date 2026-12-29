// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1c4f71fd8ef8ed95
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5810314397',
    title: 'Intelligence Agency',
    translatedTitles: { de: 'Geheimdienst', es: 'Agencia de inteligencia', fr: 'Agence de Renseignement', it: 'Agenzia dei Servizi Segreti' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'villainy'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nAttached base gains: “You may look at the top card of your deck at any time.”\nWhen Played: Look at an opponent\'s hand. You may discard a card from it. If you do, they draw a card.',
    printings: [
        { set: 'HMW', number: 205 },
    ],
});
