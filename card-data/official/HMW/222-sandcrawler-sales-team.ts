// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 796969ce7bdf4ce3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8471541200',
    title: 'Sandcrawler Sales Team',
    translatedTitles: { de: 'Sandkriecher-Verkaufsteam', es: 'Vendedores de tractor de las arenas', fr: 'Commerciaux du Char des Sables', it: 'Venditori del Cingolato del Deserto' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 2,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['jawa'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen Played: If you control a Tatooine base, you may return an upgrade that costs 3 or less to its owner\'s hand.',
    printings: [
        { set: 'HMW', number: 222 },
    ],
});
