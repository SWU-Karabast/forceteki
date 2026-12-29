// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 00e80665c42d5c7e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2922063712',
    title: 'Sith Trooper',
    translatedTitles: { de: 'Sith-Truppler', es: 'Soldado sith', fr: 'Soldat Sith', it: 'Soldato Sith' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['first order', 'sith', 'trooper'],
    keywords: [],
    text: 'On Attack: This unit gets +1/+0 for this attack for each damaged unit the defending player controls.',
    printings: [
        { set: 'JTL', number: 238 },
    ],
});
