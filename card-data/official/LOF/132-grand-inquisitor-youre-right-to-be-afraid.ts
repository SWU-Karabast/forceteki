// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 76fc36516826bfaf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0686684746',
    title: 'Grand Inquisitor',
    subtitle: 'You\'re Right to Be Afraid',
    translatedTitles: { de: 'Großinquisitor', es: 'Gran Inquisidor', fr: 'Grand Inquisiteur', it: 'Grande Inquisitore' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['hidden', 'raid'],
    text: 'Hidden\nRaid 1\nOther friendly Inquisitor units gain Hidden.',
    printings: [
        { set: 'LOF', number: 132 },
    ],
});
