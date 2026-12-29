// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9048678de4a7007c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7821324752',
    title: 'Eighth Brother',
    subtitle: 'Hunt Together',
    translatedTitles: { de: 'Achter Bruder', es: 'El Octavo Hermano', fr: 'Le Huitième Frère', it: 'Ottavo Fratello' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 7,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, he may attack an enemy unit.)\nWhen you play another unit: You may use the Force (lose your Force token). If you do, give a unit +2/+2 for this phase.',
    printings: [
        { set: 'LOF', number: 87 },
    ],
});
