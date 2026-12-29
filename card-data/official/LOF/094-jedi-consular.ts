// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ce859d12044336a2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5482818255',
    title: 'Jedi Consular',
    translatedTitles: { de: 'Jedi-Botschafter', es: 'Cónsul jedi', fr: 'Jedi Consulaire', it: 'Console Jedi' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'heroism'],
    traits: ['force', 'jedi'],
    keywords: [],
    text: 'Action [Exhaust, use the Force (lose your Force token)]: Play a unit from your hand. It costs 2 resources less.',
    printings: [
        { set: 'LOF', number: 94 },
    ],
});
