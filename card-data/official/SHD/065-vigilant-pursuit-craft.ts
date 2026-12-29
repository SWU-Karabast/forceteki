// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 97be23b9b0a8d9f4
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1982478444',
    title: 'Vigilant Pursuit Craft',
    translatedTitles: { de: 'Wachsames Jagdschiff', es: 'Nave de persecución alertada', fr: 'Appareil de Poursuite Vigilant', it: 'Nave da Inseguimento Vigile' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['transport', 'vehicle'],
    keywords: ['sentinel', 'smuggle'],
    text: 'Sentinel (Units in this arena can\'t attack your non-Sentinel units or your base.)\nSmuggle [7 resources Vigilance] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 65 },
    ],
});
