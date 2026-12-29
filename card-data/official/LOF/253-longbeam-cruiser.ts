// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3148540bcc2a3b81
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9107238716',
    title: 'Longbeam Cruiser',
    translatedTitles: { de: 'Langträger-Sternenkreuzer', es: 'Crucero Vigalarga', fr: 'Croiseur Longbeam', it: 'Incrociatore Longbeam' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 6,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: ['restore'],
    text: 'Restore 1 (When this unit attacks, heal 1 damage from your base.)',
    printings: [
        { set: 'LOF', number: 253 },
    ],
});
