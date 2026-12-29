// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f47072f75f152dbd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8796918121',
    title: 'The Wrong Ride',
    translatedTitles: { de: 'Gefährliche Mitfahrgelegenheit', es: 'El vehículo equivocado', fr: 'Faire Fausse Route', it: 'Passaggio Sbagliato' },
    type: 'event',
    cost: 3,
    aspects: ['cunning'],
    traits: ['disaster'],
    keywords: ['plot'],
    text: 'Exhaust 2 enemy resources.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 235 },
    ],
});
