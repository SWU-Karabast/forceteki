// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 59bdb9c4a50591c7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3476041913',
    title: 'Low Altitude Gunship',
    translatedTitles: { de: 'TFAT/i-Kanonenboot', es: 'Cañonera de baja altitud', fr: 'Canonnière de Basse Altitude', it: 'Cannoniera da Bassa Quota' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 5,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: Choose an enemy unit. Deal 1 damage to it for each friendly Republic unit.',
    printings: [
        { set: 'TWI', number: 149 },
    ],
});
