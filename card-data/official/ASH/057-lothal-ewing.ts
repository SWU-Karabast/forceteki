// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fac39125dd9a416b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6287790677',
    title: 'Lothal E-Wing',
    translatedTitles: { de: 'E-Flügler von Lothal', es: 'Ala–E de Lothal', fr: 'E-Wing de Lothal', it: 'Ala-E di Lothal' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['heroism', 'vigilance'],
    traits: ['fighter', 'new republic', 'vehicle'],
    keywords: ['restore'],
    text: 'While an enemy unit is upgraded, this unit gains Restore 2. (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'ASH', number: 57 },
    ],
});
