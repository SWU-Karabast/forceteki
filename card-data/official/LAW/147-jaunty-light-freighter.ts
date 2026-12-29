// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 436ee1f6260ee489
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1925389607',
    title: 'Jaunty Light Freighter',
    translatedTitles: { de: 'Flotter Frachter', es: 'Carguero ligero flamante', fr: 'Cargo Léger Élégant', it: 'Mercantile Leggero Pimpante' },
    type: 'unit',
    cost: 4,
    power: 1,
    hp: 1,
    arena: 'space',
    aspects: ['command', 'heroism'],
    traits: ['transport', 'vehicle'],
    keywords: [],
    text: 'When Played: Give an Experience token to this unit for each different aspect among units you control.',
    printings: [
        { set: 'LAW', number: 147 },
    ],
});
