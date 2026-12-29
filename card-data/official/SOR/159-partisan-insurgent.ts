// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ae31dde002d94bc8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4642322279',
    title: 'Partisan Insurgent',
    translatedTitles: { de: 'Kämpfer der Partisanen', es: 'Partisano insurgente', fr: 'Insurgé Partisan', it: 'Rivoluzionario Partigiano' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['rebel', 'trooper'],
    keywords: ['raid'],
    text: 'While you control another Aggression unit, this unit gains Raid 2. (It gets +2/+0 while attacking.)',
    printings: [
        { set: 'SOR', number: 159 },
    ],
});
