// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5c178b845783b23a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9963012140',
    title: 'Liberty',
    subtitle: 'Draw Their Fire!',
    translatedTitles: { es: 'Libertad' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 9,
    hp: 7,
    arena: 'space',
    aspects: ['cunning', 'heroism'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel\nWhen Played/On Attack: Exhaust an enemy unit and return all upgrades on it that cost 4 or less to their owner\'s hands.',
    printings: [
        { set: 'LAW', number: 224 },
    ],
});
