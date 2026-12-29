// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f04c1f055443ac2f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8641698344',
    title: 'The Ghost',
    subtitle: 'Home of the Spectres',
    translatedTitles: { de: 'Ghost', es: 'Espíritu', fr: 'Ghost', it: 'Ghost' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['command', 'cunning', 'heroism'],
    traits: ['rebel', 'spectre', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played: You may give an Experience token and a Shield token to a unit. If you control a Vigilance or Aggression unit, you may give an Experience token and a Shield token to each of up to 2 units instead.',
    printings: [
        { set: 'LAW', number: 69 },
    ],
});
