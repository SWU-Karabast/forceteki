// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d99e55948c35bea0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6744545975',
    title: 'Trask Walker',
    translatedTitles: { de: 'Trask-Läufer', es: 'Andador Trask', fr: 'Marcheur de Trask', it: 'Camminatore di Trask' },
    type: 'unit',
    cost: 8,
    power: 5,
    hp: 9,
    arena: 'ground',
    aspects: ['command'],
    traits: ['vehicle', 'walker'],
    keywords: [],
    text: 'When Played/On Attack: Choose a unit in your discard pile that costs 7 or less. Either put that card on the bottom of your deck and heal 3 damage from your base or return it to your hand.',
    printings: [
        { set: 'ASH', number: 133 },
    ],
});
