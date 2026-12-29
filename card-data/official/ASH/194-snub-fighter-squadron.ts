// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ee3556963432da04
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3607969168',
    title: 'Snub Fighter Squadron',
    translatedTitles: { de: 'Einmannjäger-Staffel', es: 'Escuadrón de monoplazas', fr: 'Escadron de Mini-chasseurs', it: 'Squadriglia di Caccia Snub' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['fighter', 'underworld', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: Deal 1 damage to a space unit.',
    printings: [
        { set: 'ASH', number: 194 },
    ],
});
