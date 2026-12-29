// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0e37c1aecdffa4dc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3033790509',
    title: 'Captain Typho',
    subtitle: 'Protecting the Senator',
    translatedTitles: { es: 'Capitán Typho', fr: 'Capitaine Typho', it: 'Capitano Typho' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['naboo', 'republic', 'trooper'],
    keywords: ['sentinel'],
    text: 'When Played/On Attack: Give a unit Sentinel for this phase.',
    printings: [
        { set: 'TWI', number: 46 },
    ],
});
