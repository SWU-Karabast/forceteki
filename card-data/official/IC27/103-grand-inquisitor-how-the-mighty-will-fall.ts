// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0f934dd8cb770bf6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4369298974',
    title: 'Grand Inquisitor',
    subtitle: 'How the Mighty Will Fall',
    translatedTitles: { de: 'Großinquisitor', es: 'Gran Inquisidor', fr: 'Grand Inquisiteur', it: 'Grande Inquisitore' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['raid', 'saboteur'],
    text: 'While this unit is damaged, he gains Raid 3 and Saboteur.',
    printings: [
        { set: 'IC27', number: 103 },
    ],
});
