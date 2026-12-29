// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9f136e7d166e819c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8117080217',
    title: 'Admiral Ozzel',
    subtitle: 'Overconfident',
    translatedTitles: { es: 'Almirante Ozzel', fr: 'Amiral Ozzel' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: [],
    text: 'Action [Exhaust]: Play an Imperial unit from your hand (paying its cost). It enters play ready. Each opponent may ready a unit.',
    printings: [
        { set: 'SOR', number: 129 },
    ],
});
