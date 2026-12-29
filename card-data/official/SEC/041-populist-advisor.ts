// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a63b183c5d672117
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5037262613',
    title: 'Populist Advisor',
    translatedTitles: { de: 'Populistischer Berater', es: 'Consejero populista', fr: 'Conseiller Populiste', it: 'Consigliere Localista' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['heroism', 'vigilance'],
    traits: ['new republic', 'official'],
    keywords: ['sentinel'],
    text: 'When an enemy unit\'s attack ends: If it dealt combat damage to your base, this unit gains Sentinel for this phase. (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'SEC', number: 41 },
    ],
});
