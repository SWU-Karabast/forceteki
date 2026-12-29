// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ef8abd228381043e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7572957828',
    title: 'Defenders of the Forest',
    translatedTitles: { de: 'Verteidiger des Waldes', es: 'Defensores del bosque', fr: 'Défenseurs de la Forêt', it: 'Difensori della Foresta' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 3,
    arena: 'ground',
    aspects: ['command'],
    traits: ['ewok'],
    keywords: ['ambush', 'overwhelm'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'ASH', number: 129 },
        { set: 'IC27', number: 91 },
    ],
});
