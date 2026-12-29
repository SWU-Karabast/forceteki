// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e824b189c1dbdea1
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6028207223',
    title: 'Pirated Starfighter',
    translatedTitles: { de: 'Gekaperter Sternenjäger', es: 'Caza estelar pirata', fr: 'Chasseur Piraté', it: 'Astrocaccia Pirata' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['cunning'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['raid'],
    text: 'Raid 1 (This unit gets +1/+0 while attacking.)\nWhen Played: Return a friendly non-leader unit to its owner\'s hand.',
    printings: [
        { set: 'SOR', number: 209 },
    ],
});
