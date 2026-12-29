// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 77a5e188827c6cc9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9624598578',
    title: '501st Veteran',
    translatedTitles: { de: 'Veteran der 501.', es: 'Veterano de la 501', fr: 'Vétéran de la 501e', it: 'Veterano della 501a' },
    type: 'unit',
    cost: 2,
    power: 0,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'vigilance'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['grit', 'raid', 'sentinel'],
    text: 'Grit\nRaid 1\nWhile this unit is undamaged it gains Sentinel.',
    printings: [
        { set: 'TS26', number: 20 },
    ],
});
