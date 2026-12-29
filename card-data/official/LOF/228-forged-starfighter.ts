// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 841d8b8f8f6b2a2e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6082085272',
    title: 'Forged Starfighter',
    translatedTitles: { de: 'Jäger aus der Sternenschmiede', es: 'Caza estelar de la Forja', fr: 'Chasseur de la Forge', it: 'Astrocaccia della Star Forge' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 1,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['fighter', 'sith', 'vehicle'],
    keywords: ['hidden', 'raid'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nRaid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'LOF', number: 228 },
    ],
});
