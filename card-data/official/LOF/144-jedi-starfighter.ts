// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2a3159785b3b6b1c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3363314608',
    title: 'Jedi Starfighter',
    translatedTitles: { de: 'Jedi-Sternenjäger', es: 'Caza estelar jedi', fr: 'Chasseur Jedi', it: 'Astrocaccia Jedi' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fighter', 'jedi', 'republic', 'vehicle'],
    keywords: [],
    text: 'On Attack: You may deal 1 damage to a space unit.',
    printings: [
        { set: 'LOF', number: 144 },
    ],
});
