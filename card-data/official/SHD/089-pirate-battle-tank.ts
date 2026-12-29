// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9692083e69024580
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8552719712',
    title: 'Pirate Battle Tank',
    translatedTitles: { de: 'Piraten-Kampfpanzer', es: 'Tanque pirata', fr: 'Char de Combat Pirate', it: 'Carro da Battaglia Pirata' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['tank', 'underworld', 'vehicle'],
    keywords: ['sentinel', 'smuggle'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nSmuggle [7 resources Command Villainy] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 89 },
    ],
});
