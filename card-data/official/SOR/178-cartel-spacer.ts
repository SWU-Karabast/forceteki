// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 90a2f6f5df59b179
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3802299538',
    title: 'Cartel Spacer',
    translatedTitles: { de: 'Kartell-Spacer', es: 'Nave del Cártel', fr: 'Astropilote du Cartel', it: 'Navigante del Cartello' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: [],
    text: 'When Played: If you control another Cunning unit, exhaust an enemy unit that costs 4 or less.',
    printings: [
        { set: 'SOR', number: 178 },
    ],
});
