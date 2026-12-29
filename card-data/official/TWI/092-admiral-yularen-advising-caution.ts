// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eb5285a6700e7cd5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0268657344',
    title: 'Admiral Yularen',
    subtitle: 'Advising Caution',
    translatedTitles: { es: 'Almirante Yularen', fr: 'Amiral Yularen', it: 'Ammiraglio Yularen' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'republic'],
    keywords: ['restore'],
    text: 'Restore 1\nEach other friendly Heroism unit gets +0/+1.',
    printings: [
        { set: 'TWI', number: 92 },
    ],
});
