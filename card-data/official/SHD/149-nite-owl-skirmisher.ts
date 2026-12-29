// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 61467a7dace61a5f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6037778228',
    title: 'Nite Owl Skirmisher',
    translatedTitles: { de: 'Kämpferin der Nite Owls', es: 'Hostigadora de los Búhos Nocturnos', fr: 'Tirailleur des Nite Owl', it: 'Schermagliatrice delle Nite Owl' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['mandalorian', 'trooper'],
    keywords: ['smuggle'],
    text: 'Smuggle [5 resources Aggression Heroism] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 149 },
    ],
});
