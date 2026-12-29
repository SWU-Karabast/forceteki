// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 10bc6986879ee47e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0828695133',
    title: 'Seventh Sister',
    subtitle: 'Implacable Inquisitor',
    translatedTitles: { de: 'Siebte Schwester', es: 'La Séptima Hermana', fr: 'La Septième Soeur', it: 'Settima Sorella' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['saboteur'],
    text: 'Saboteur\nWhen Attack Ends: If this unit dealt combat damage to an opponent\'s base, you may deal 3 damage to a ground unit that opponent controls.',
    printings: [
        { set: 'SOR', number: 133 },
    ],
});
