// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 22d192c687bc4115
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2739464284',
    title: 'Gamorrean Guards',
    translatedTitles: { de: 'Gamorreanische Wachen', es: 'Guardias gamorreanos', fr: 'Gardes Gamoréens', it: 'Guardie Gamorreane' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['underworld'],
    keywords: ['sentinel'],
    text: 'While you control another Cunning unit, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SOR', number: 211 },
    ],
});
