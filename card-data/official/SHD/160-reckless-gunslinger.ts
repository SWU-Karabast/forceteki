// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 153c378f869217e4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9690731982',
    title: 'Reckless Gunslinger',
    translatedTitles: { de: 'Hitzköpfige Revolverheldin', es: 'Pistolera temeraria', fr: 'Pistolero Inconscient', it: 'Pistolera Spericolata' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['underworld'],
    keywords: ['smuggle'],
    text: 'When Played: Deal 1 damage to each base.\nSmuggle [3 resources Aggression] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 160 },
    ],
});
