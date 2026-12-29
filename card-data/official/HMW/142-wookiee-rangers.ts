// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 03ccca4594b3568f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9324135917',
    title: 'Wookiee Rangers',
    translatedTitles: { de: 'Wookiee-Ranger', es: 'Comando forestal wookiee', fr: 'Gardes Forestiers Wookies', it: 'Ranger Wookiee' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'ground',
    aspects: ['command'],
    traits: ['wookiee'],
    keywords: ['sentinel'],
    text: 'While you control another Wookiee unit or a Kashyyyk base, this unit gains Sentinel. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'HMW', number: 142 },
    ],
});
