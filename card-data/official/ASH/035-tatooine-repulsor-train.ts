// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 94886beb5893ccae
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9629363501',
    title: 'Tatooine Repulsor Train',
    translatedTitles: { de: 'Tatooine-Repulsorzug', es: 'Tren repulsor de Tatooine', fr: 'Train à Répulsion de Tatooine', it: 'Treno a Repulsione di Tatooine' },
    type: 'unit',
    cost: 7,
    power: 8,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'command'],
    traits: ['speeder', 'underworld', 'vehicle'],
    keywords: [],
    text: 'This unit can\'t be attacked while you control 2 or more exhausted units (unless it gains Sentinel).\nOn Attack: Deal 2 damage to a ground unit for each friendly exhausted unit.',
    printings: [
        { set: 'ASH', number: 35 },
    ],
});
