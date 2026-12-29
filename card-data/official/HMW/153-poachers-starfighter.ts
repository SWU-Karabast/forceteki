// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dae88e3d6e170ab8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5492335894',
    title: 'Poacher\'s Starfighter',
    translatedTitles: { de: 'Sternenjäger der Wilderer', es: 'Caza estelar de cazador furtivo', fr: 'Chasseur des Braconniers', it: 'Astrocaccia dei Bracconieri' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'space',
    aspects: ['aggression', 'villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: You may defeat this unit. If you do, create a Beast token and deal 1 damage to it.',
    printings: [
        { set: 'HMW', number: 153 },
    ],
});
