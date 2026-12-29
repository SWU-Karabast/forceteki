// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9860d6b58f77725d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7248761207',
    title: 'FN Trooper Corps',
    translatedTitles: { de: 'FN-Truppler-Korps', es: 'Infantería FN', fr: 'Soldats du Corps FN', it: 'Corpo di Fanteria FN' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['first order', 'trooper'],
    keywords: ['plot'],
    text: 'When Played: Give an Experience token to another friendly unit.\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 243 },
    ],
});
