// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f956569e1b0e0600
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2812074334',
    title: 'Doctor Pershing',
    subtitle: 'Dedicated to Research',
    translatedTitles: { de: 'Doktor Pershing', fr: 'Docteur Pershing', it: 'Dottor Pershing' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 0,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['new republic'],
    keywords: ['support'],
    text: 'Support (When you play this unit, you may attack with another unit. It gains this unit\'s other abilities for this attack.)\nOn Attack: If this unit has 3 or more remaining HP, draw a card.',
    printings: [
        { set: 'ASH', number: 72 },
    ],
});
