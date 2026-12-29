// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 345f9540dc3dd042
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0407515487',
    title: 'Callous Bounty Hunter',
    translatedTitles: { de: 'Kaltblütiger Kopfgeldjäger', es: 'Cazarrecompensas insensible', fr: 'Chasseur de Primes Insensible', it: 'Cacciatore di Taglie Cinico' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['bounty hunter', 'underworld'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LAW', number: 250 },
    ],
});
