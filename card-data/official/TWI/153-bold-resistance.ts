// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2b314e5134cedd4c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8022262805',
    title: 'Bold Resistance',
    translatedTitles: { de: 'Mutiger Widerstand', es: 'Resistencia audaz', fr: 'Résistance Audacieuse', it: 'Resistenza Audace' },
    type: 'event',
    cost: 3,
    aspects: ['aggression', 'heroism'],
    traits: ['tactic'],
    keywords: [],
    text: 'Choose up to 3 units that share the same Trait. Each of those units gets +2/+0 for this phase.',
    printings: [
        { set: 'TWI', number: 153 },
        { set: 'IC27', number: 125 },
    ],
});
