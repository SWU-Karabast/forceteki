// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 82629e8050cc271f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6853970496',
    title: 'Slaver\'s Freighter',
    translatedTitles: { de: 'Sklavenjäger-Frachter', es: 'Carguero de esclavistas', fr: 'Cargo des Esclavagistes', it: 'Mercantile Schiavista' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: You may ready another unit with power equal to or less than the number of upgrades on enemy units.',
    printings: [
        { set: 'SHD', number: 189 },
    ],
});
