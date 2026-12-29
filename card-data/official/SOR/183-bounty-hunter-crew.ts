// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2eddc016eb5e94ab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3684950815',
    title: 'Bounty Hunter Crew',
    translatedTitles: { de: 'Kopfgeldjäger-Crew', es: 'Banda de cazarrecompensas', fr: 'Équipe de Chasseurs de Primes', it: 'Banda di Cacciatori di Taglie' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: You may return an event from a discard pile to its owner\'s hand.',
    printings: [
        { set: 'SOR', number: 183 },
    ],
});
