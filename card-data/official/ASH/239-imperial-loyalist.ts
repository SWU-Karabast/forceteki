// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1d51ad6d9d050c7c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1379910767',
    title: 'Imperial Loyalist',
    translatedTitles: { de: 'Loyalist des Imperiums', es: 'Leal al Imperio', fr: 'Loyaliste Impérial', it: 'Lealista Imperiale' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['imperial'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'ASH', number: 239 },
    ],
});
