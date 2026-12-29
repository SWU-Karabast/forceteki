// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ebabea8238f02a46
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7449157652',
    title: 'Commander Gree',
    subtitle: 'Of the 41st Elite Corps',
    translatedTitles: { es: 'Comandante Gree', fr: 'Commandant Gree', it: 'Comandante Gree' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 6,
    arena: 'ground',
    aspects: ['command'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['raid'],
    text: 'While there are 3 or more Command aspect icons among friendly units (including this one) and upgrades, this unit gains Raid 4.',
    printings: [
        { set: 'HMW', number: 138 },
    ],
});
