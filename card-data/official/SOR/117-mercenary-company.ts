// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 652282e697faa9b4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6718924441',
    title: 'Mercenary Company',
    translatedTitles: { de: 'Söldnertruppe', es: 'Compañía mercenaria', fr: 'Compagnie de Mercenaires', it: 'Compagnia Mercenaria' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command'],
    traits: ['trooper', 'underworld'],
    keywords: ['ambush', 'overwhelm'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'SOR', number: 117 },
        { set: 'SHD', number: 121 },
    ],
});
