// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f890bd861a4d2b01
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2608322291',
    title: 'Cartel Heavy Fighter',
    translatedTitles: { de: 'Schwerer Jäger des Kartells', es: 'Caza pesado del Cártel', fr: 'Chasseur Lourd du Cartel', it: 'Caccia Pesante del Cartello' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: [],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'LAW', number: 259 },
    ],
});
