// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dcdab9ed703808b9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6253392993',
    title: 'Bright Hope',
    subtitle: 'The Last Transport',
    translatedTitles: { es: 'Esperanza Brillante' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 2,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: You may return a friendly non-leader ground unit to its owner\'s hand. If you do, draw a card.',
    printings: [
        { set: 'SOR', number: 99 },
    ],
});
