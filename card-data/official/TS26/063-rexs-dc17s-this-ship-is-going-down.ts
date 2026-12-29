// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3df6972ad118925c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4781765221',
    title: 'Rex\'s DC-17s',
    subtitle: 'This Ship is Going Down',
    translatedTitles: { de: 'Rex\' DC-17-Pistolen', es: 'Blásteres DC-17 de Rex', fr: 'Paire de DC-17 de Rex', it: 'DC-17 di Rex' },
    type: 'upgrade',
    unique: true,
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'heroism'],
    traits: ['item', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains: “When an enemy unit readies during the action phase: Ready this unit. Use this ability only once each round.”',
    printings: [
        { set: 'TS26', number: 63 },
    ],
});
