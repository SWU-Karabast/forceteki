// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a1b44907ddb8a7c4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4895747419',
    title: 'Consolidation of Power',
    translatedTitles: { de: 'Macht konsolidieren', es: 'Consolidación de poder', fr: 'Consolidation du Pouvoir', it: 'Consolidare il Potere' },
    type: 'event',
    cost: 6,
    aspects: ['command', 'villainy'],
    traits: ['plan'],
    keywords: [],
    text: 'Choose any number of friendly units. You may play a unit from your hand if its cost is less than or equal to the combined power of the chosen units for free. Then, defeat the chosen units.',
    printings: [
        { set: 'TWI', number: 89 },
    ],
});
