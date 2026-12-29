// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9afa93d63ad3abca
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9215616457',
    title: 'Bright Hope',
    subtitle: 'Narrow Escape',
    translatedTitles: { es: 'Esperanza Brillante' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'IBH', number: 26 },
    ],
});
