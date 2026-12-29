// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a7f91857ebf485d3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0505904136',
    title: 'Scanning Officer',
    translatedTitles: { de: 'Scanner-Offizierin', es: 'Oficial de sensores', fr: 'Officier Analyste', it: 'Ufficiale alle Scansioni' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['imperial', 'official'],
    keywords: ['smuggle'],
    text: 'When Played: Reveal 3 enemy resources. Defeat each resource with the Smuggle keyword revealed this way. For each resource defeated this way, its controller resources the top card of their deck.',
    printings: [
        { set: 'SHD', number: 114 },
    ],
});
