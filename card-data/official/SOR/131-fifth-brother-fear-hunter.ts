// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6ea8ae619ceb9492
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8395007579',
    title: 'Fifth Brother',
    subtitle: 'Fear Hunter',
    translatedTitles: { de: 'Fünfter Bruder', es: 'El Quinto Hermano', fr: 'Le Cinquième Frère', it: 'Quinto Fratello' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['raid'],
    text: 'This unit gains Raid 1 for each damage on him. (He gets +1/+0 while attacking for each damage on him.)\nOn Attack: You may deal 1 damage to this unit and 1 damage to another ground unit.',
    printings: [
        { set: 'SOR', number: 131 },
    ],
});
