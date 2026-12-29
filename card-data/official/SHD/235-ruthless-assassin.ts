// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ec2642a149194923
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3803148745',
    title: 'Ruthless Assassin',
    translatedTitles: { de: 'Gnadenloser Killer', es: 'Asesino despiadado', fr: 'Assassin Impitoyable', it: 'Assassino Spietato' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: Deal 2 damage to a friendly unit.',
    printings: [
        { set: 'SHD', number: 235 },
    ],
});
