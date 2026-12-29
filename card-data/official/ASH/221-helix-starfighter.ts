// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: dc83581039c2fc90
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4212933603',
    title: 'Helix Starfighter',
    translatedTitles: { de: 'Helix-Sternenjäger', es: 'Caza estelar Helix', fr: 'Chasseur Helix', it: 'Astrocaccia Helix' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: If an opponent controls a space unit, give a Shield token to this unit. Otherwise, give 2 Advantage tokens to this unit.',
    printings: [
        { set: 'ASH', number: 221 },
    ],
});
