// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 54cba5c28dea9c40
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4156019795',
    title: 'The Cyborg Mech',
    subtitle: 'Mysterious Threat',
    translatedTitles: { de: 'Der Cyborg-Mech', es: 'Cíborg mecánico', fr: 'Le Cyborg Mecha', it: 'Meccanocyborg' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 3,
    hp: 7,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['fringe'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: Either deal 2 damage to an undamaged ground unit or 5 damage to a damaged ground unit.',
    printings: [
        { set: 'ASH', number: 147 },
    ],
});
