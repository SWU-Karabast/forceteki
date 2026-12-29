// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3a0bd9d2113f5541
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5952331790',
    title: 'Night Wind Assailants',
    translatedTitles: { de: 'Nachtwind-Attentäter', es: 'Asaltantes del Viento Nocturno', fr: 'Assaillants du Night Wind', it: 'Assalitori del Vento Notturno' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['underworld'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'LAW', number: 251 },
    ],
});
