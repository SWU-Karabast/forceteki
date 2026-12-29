// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5c22ddc73144bd4e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6135081953',
    title: 'Doctor Evazan',
    subtitle: 'Wanted on Twelve Systems',
    translatedTitles: { de: 'Doktor Evazan', fr: 'Docteur Evazan', it: 'Dottor Evazan' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['underworld'],
    keywords: ['bounty', 'shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to him.)\nBounty — Ready up to 12 resources. (When this unit is defeated or captured, your opponent collects his bounty.)',
    printings: [
        { set: 'SHD', number: 185 },
    ],
});
