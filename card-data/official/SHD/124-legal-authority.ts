// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7e5721a899ceaa66
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8877249477',
    title: 'Legal Authority',
    translatedTitles: { de: 'Rechtliche Befugnis', es: 'Autoridad legal', fr: 'Autorité Légale', it: 'Autorità Legale' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['law'],
    keywords: [],
    text: 'Attach to a friendly unit.\nWhen Played: Attached unit captures an enemy non-leader unit with less power than it. (Put the captured card facedown under attached unit until attached unit leaves play.)',
    printings: [
        { set: 'SHD', number: 124 },
    ],
});
