// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 662b9f10fc73ac09
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5521821831',
    title: 'Charged with Espionage',
    translatedTitles: { de: 'Wegen Spionage angeklagt', es: 'Acusación de espionaje', fr: 'Accusé d\'Espionnage', it: 'Accusa di Spionaggio' },
    type: 'event',
    cost: 2,
    aspects: ['cunning'],
    traits: ['law'],
    keywords: [],
    text: 'You may disclose Cunning Cunning (reveal cards from your hand with these aspect icons among them). If you do, look at an opponent\'s hand and discard a unit from it.',
    printings: [
        { set: 'SEC', number: 230 },
    ],
});
