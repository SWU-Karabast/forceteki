// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 67c4ea3eff5ffd56
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3242169334',
    title: 'Relic Scavenger',
    translatedTitles: { de: 'Reliktsammler', es: 'Saqueador de reliquias', fr: 'Pilleur de Reliques', it: 'Saccheggiatore di Reliquie' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['command'],
    traits: ['fringe'],
    keywords: ['restore'],
    text: 'Restore 2 (When this unit attacks, heal 2 damage from your base.)',
    printings: [
        { set: 'LOF', number: 116 },
    ],
});
