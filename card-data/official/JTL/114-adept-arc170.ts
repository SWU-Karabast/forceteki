// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: e1641a309ead1569
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7500360419',
    title: 'Adept ARC-170',
    translatedTitles: { de: 'Versierter ARC-170', es: 'ARC-170 habilidoso', fr: 'ARC-170 Avisé', it: 'ARC-170 Qualificato' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'JTL', number: 114 },
    ],
});
