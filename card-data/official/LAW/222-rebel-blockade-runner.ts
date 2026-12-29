// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a47f088e71c57781
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0168310973',
    title: 'Rebel Blockade Runner',
    translatedTitles: { de: 'Blockadebrecher der Rebellen', es: 'Nave antibloqueo rebelde', fr: 'Forceur de Blocus Rebelle', it: 'Forzablocchi Ribelle' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 222 },
    ],
});
