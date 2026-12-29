// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 87afab2411625ad1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2968188569',
    title: 'The Purrgil King',
    subtitle: 'Leading The Journey',
    translatedTitles: { de: 'Der Purrgil-König', es: 'El rey de los purrgils', fr: 'Le Roi Purrgil', it: 'Re dei Purrgil' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 4,
    hp: 12,
    arena: 'space',
    aspects: ['command'],
    traits: ['creature'],
    keywords: ['restore'],
    text: 'Restore 4\nWhen Played: Draw a card for each friendly unit with 7 or more remaining HP.',
    printings: [
        { set: 'LOF', number: 121 },
    ],
});
