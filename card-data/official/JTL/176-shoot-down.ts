// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 8e62d6d49e1879b3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7730475388',
    title: 'Shoot Down',
    translatedTitles: { de: 'Abschießen', es: 'Abatir al blanco', fr: 'Abattre', it: 'Abbattimento' },
    type: 'event',
    cost: 2,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: [],
    text: 'Deal 3 damage to a space unit. If that unit is defeated this way, you may deal 2 damage to a base.',
    printings: [
        { set: 'JTL', number: 176 },
    ],
});
