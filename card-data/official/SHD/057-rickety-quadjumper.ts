// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 288fb3a76c6e46df
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7291903225',
    title: 'Rickety Quadjumper',
    translatedTitles: { de: 'Klappriger Quadjumper', es: 'Saltador quad destartalado', fr: 'Quadjumper Bringuebalant', it: 'Quadjumper Sgangherato' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fringe', 'transport', 'vehicle'],
    keywords: [],
    text: 'On Attack: You may reveal the top card of your deck. If it\'s not a unit, give an Experience token to another unit. (Leave the revealed card on top of your deck.)',
    printings: [
        { set: 'SHD', number: 57 },
        { set: 'LAW', number: 115 },
    ],
});
