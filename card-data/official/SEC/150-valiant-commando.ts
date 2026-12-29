// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f2a116ceb8935bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7315775303',
    title: 'Valiant Commando',
    translatedTitles: { de: 'Tapferer Kommandosoldat', es: 'Comando audaz', fr: 'Vaillant Commando', it: 'Commando Valoroso' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'trooper'],
    keywords: [],
    text: 'When Attack Ends: If this unit dealt combat damage to a base, you may defeat this unit. If you do, deal 3 damage to that base.',
    printings: [
        { set: 'SEC', number: 150 },
    ],
});
