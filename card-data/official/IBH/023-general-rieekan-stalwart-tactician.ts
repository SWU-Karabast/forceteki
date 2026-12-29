// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 40c18876c4a958c7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8709200009',
    title: 'General Rieekan',
    subtitle: 'Stalwart Tactician',
    translatedTitles: { fr: 'Général Rieekan', it: 'Generale Rieekan' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['official', 'rebel'],
    keywords: [],
    text: 'Action [Exhaust]: Attack with another Heroism unit. It gets +2/+0 for this attack. (You can only attack with a ready friendly unit.)',
    printings: [
        { set: 'IBH', number: 23 },
    ],
});
