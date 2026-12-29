// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 860db0966aa52c1a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7011917463',
    title: 'Kylo\'s TIE Silencer',
    subtitle: 'Follow My Lead',
    translatedTitles: { de: 'Kylos TIE-Silencer', es: 'Silenciador TIE de Kylo', fr: 'TIE Silencer de Kylo', it: 'TIE Silencer di Kylo' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 4,
    hp: 4,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'first order', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)\nWhen this unit is discarded from your hand: For this phase, you may play it from your discard pile (paying its cost).',
    printings: [
        { set: 'IC27', number: 63 },
    ],
});
