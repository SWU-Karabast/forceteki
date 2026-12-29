// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: feaebf69e621b18b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4512477799',
    title: 'Hoth Lieutenant',
    translatedTitles: { de: 'Hoth-Lieutenant', es: 'Teniente de Hoth', fr: 'Lieutenant de Hoth', it: 'Tenente di Hoth' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'When Played: You may attack with another unit. It gets +2/+0 for this attack. (You can only attack with a ready friendly unit.)',
    printings: [
        { set: 'IBH', number: 64 },
    ],
});
