// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 521c58ce23a1ba18
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6300552434',
    title: 'Gold Leader',
    subtitle: 'Fastest Ship in the Fleet',
    translatedTitles: { de: 'Gold Eins', es: 'Jefe Oro', it: 'Capo Oro' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)\nWhile this unit is defending, the attacker gets –1/–0.',
    printings: [
        { set: 'JTL', number: 54 },
    ],
});
