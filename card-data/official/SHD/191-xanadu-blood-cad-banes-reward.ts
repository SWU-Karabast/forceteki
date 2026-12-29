// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 473099bccffecc2c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5818136044',
    title: 'Xanadu Blood',
    subtitle: 'Cad Bane\'s Reward',
    translatedTitles: { de: 'Xanadu-Blut', es: 'Sangre de Xanadú' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 2\nWhen Played/On Attack: You may return another friendly non-leader Underworld unit to its owner\'s hand. If you do, exhaust an enemy unit or resource.',
    printings: [
        { set: 'SHD', number: 191 },
    ],
});
