// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: d72b6a8e701246e1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3099740319',
    title: 'Blockade Runner',
    translatedTitles: { de: 'Blockadebrecher', es: 'Nave antibloqueo', fr: 'Forceur de Blocus', it: 'Forzablocchi' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen Attack Ends: If this unit dealt combat damage to a base, you may give an Experience token to this unit.',
    printings: [
        { set: 'LOF', number: 166 },
    ],
});
