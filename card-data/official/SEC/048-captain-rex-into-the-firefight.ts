// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: bda61729d4c02c1f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1768040578',
    title: 'Captain Rex',
    subtitle: 'Into the Firefight',
    translatedTitles: { es: 'Capitán Rex', fr: 'Capitaine Rex', it: 'Capitano Rex' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 7,
    hp: 7,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['sentinel'],
    text: 'When Played:Give this unit and an enemy unit Sentinel for this phase.\nWhen Attack Ends: If this unit survived, give it and an enemy unit Sentinel for this phase.',
    printings: [
        { set: 'SEC', number: 48 },
    ],
});
