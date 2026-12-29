// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eed634833cd94338
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8991513192',
    title: 'Hunting Nexu',
    translatedTitles: { de: 'Nexu auf der Pirsch', es: 'Nexu cazador', fr: 'Nexu en Chasse', it: 'Nexu Cacciatore' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['creature'],
    keywords: ['raid'],
    text: 'While you control another Aggression unit, this unit gains Raid 2. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'SHD', number: 168 },
        { set: 'LOF', number: 162 },
    ],
});
