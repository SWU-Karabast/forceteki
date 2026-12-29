// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ef8172746e463a61
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8691800148',
    title: 'Reinforcement Walker',
    translatedTitles: { de: 'Verstärkungskampfläufer', es: 'Andador de refuerzo', fr: 'Marcheur en Renfort', it: 'Camminatore di Rinforzo' },
    type: 'unit',
    cost: 8,
    power: 6,
    hp: 9,
    arena: 'ground',
    aspects: ['command'],
    traits: ['vehicle', 'walker'],
    keywords: [],
    text: 'When Played/On Attack: Look at the top card of your deck. Either draw that card or discard it and heal 3 damage from your base.',
    printings: [
        { set: 'SOR', number: 119 },
    ],
});
