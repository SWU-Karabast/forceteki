// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 31ec7ba331c12004
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1938453783',
    title: 'Armed to the Teeth',
    translatedTitles: { de: 'Bis an die Zähne bewaffnet', es: 'Armados hasta los dientes', fr: 'Armé Jusqu\'aux Dents', it: 'Armato Fino ai Denti' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression'],
    traits: ['supply', 'weapon'],
    keywords: ['smuggle'],
    text: 'Attached unit gains: “On Attack: Give another friendly unit +2/+0 for this phase.”\nSmuggle [4 resources Aggression] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 175 },
    ],
});
