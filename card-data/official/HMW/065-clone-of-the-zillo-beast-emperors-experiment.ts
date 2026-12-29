// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1e7965a8e3ce171d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2558977875',
    title: 'Clone of the Zillo Beast',
    subtitle: 'Emperor\'s Experiment',
    translatedTitles: { de: 'Klon des Zillo-Biests', es: 'Clon de la bestia zillo', fr: 'Clone de la Bête de Zillo', it: 'Clone della Bestia Zillo' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['clone', 'creature'],
    keywords: [],
    text: 'Other friendly units get –2/–2.\nOn Attack: You may give a Weakness token to a unit.',
    printings: [
        { set: 'HMW', number: 65 },
    ],
});
