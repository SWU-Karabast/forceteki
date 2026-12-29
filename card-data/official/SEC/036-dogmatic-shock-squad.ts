// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a929e4fdbeefd189
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3796991604',
    title: 'Dogmatic Shock Squad',
    translatedTitles: { de: 'Dogmatische Schocktruppler', es: 'Tropa de choque dogmática', fr: 'Escouade de Choc Dogmatique', it: 'Squadra di Incursori Dogmatica' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['plot', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nPlot (When you deploy a leader, you may play this card from your resources, paying its cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SEC', number: 36 },
    ],
});
