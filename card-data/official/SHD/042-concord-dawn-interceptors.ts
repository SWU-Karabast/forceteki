// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1fc361bad17fea15
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7486516061',
    title: 'Concord Dawn Interceptors',
    translatedTitles: { de: 'Abfangjäger von Concord Dawn', es: 'Interceptores de Concord Dawn', fr: 'Intercepteurs de Concord Dawn', it: 'Intercettori di Concord Dawn' },
    type: 'unit',
    cost: 3,
    power: 1,
    hp: 4,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['fighter', 'mandalorian', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nThis unit gets +2/+0 while defending.',
    printings: [
        { set: 'SHD', number: 42 },
        { set: 'IC27', number: 36 },
    ],
});
