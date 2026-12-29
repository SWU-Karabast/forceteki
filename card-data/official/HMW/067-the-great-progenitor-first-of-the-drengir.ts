// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 28b39c3ab74fa554
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1666373167',
    title: 'The Great Progenitor',
    subtitle: 'First of the Drengir',
    translatedTitles: { de: 'Große Stammmutter', es: 'La Gran Progenitora', fr: 'Le Grand Progéniteur', it: 'Grande Progenitrice' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 4,
    hp: 7,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['creature'],
    keywords: [],
    text: 'When Attack Ends: You may give a Weakness token to this unit. If you do, create a Beast token for each Weakness token on this unit.',
    printings: [
        { set: 'HMW', number: 67 },
    ],
});
