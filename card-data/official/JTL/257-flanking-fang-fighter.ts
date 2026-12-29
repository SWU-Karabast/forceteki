// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 575148e5de9d173d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0626954301',
    title: 'Flanking Fang Fighter',
    translatedTitles: { de: 'Flankierender Fangjäger', es: 'Caza Colmillo flanqueador', fr: 'Chasseur Fang de Flanc', it: 'Caccia Fang Fiancheggiatore' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: [],
    traits: ['fighter', 'mandalorian', 'vehicle'],
    keywords: ['raid'],
    text: 'While you control another Fighter unit, this unit gains Raid 2. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'JTL', number: 257 },
    ],
});
