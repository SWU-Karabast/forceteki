// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 26260956db2eb583
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3357486161',
    title: 'Political Pressure',
    translatedTitles: { de: 'Politischer Druck', es: 'Presión política', fr: 'Pression Politique', it: 'Pressioni Politiche' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['plan'],
    keywords: [],
    text: 'Choose an opponent. They may discard a random card from their hand. If they don\'t, create 2 Battle Droid tokens.',
    printings: [
        { set: 'TWI', number: 222 },
    ],
});
