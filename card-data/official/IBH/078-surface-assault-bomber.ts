// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 391c8e4e6552ea2b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9127322562',
    title: 'Surface Assault Bomber',
    translatedTitles: { de: 'Bodenangriffsbomber', es: 'Bombardero de ataque a tierra', fr: 'Bombardier d\'Assaut en Surface', it: 'Bombardiere da Assalto di Superficie' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 3,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'IBH', number: 78 },
    ],
});
