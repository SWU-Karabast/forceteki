// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2d2a31b36af7867b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0088477218',
    title: 'Privateer Scyk',
    translatedTitles: { de: 'Scyk-Jäger der Freibeuter', es: 'Scyk de corsario', fr: 'Scyk Corsaire', it: 'Scyk Corsaro' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'fringe', 'vehicle'],
    keywords: ['shielded'],
    text: 'While you control another Cunning unit, this unit gains Shielded. (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'SHD', number: 212 },
    ],
});
