// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 02de701a5f02ade0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0209941618',
    title: 'Sith Assassin',
    translatedTitles: { de: 'Sith-Attentäter', es: 'Asesino sith', fr: 'Assassin Sith', it: 'Assassino Sith' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['force', 'sith'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)',
    printings: [
        { set: 'SEC', number: 238 },
    ],
});
