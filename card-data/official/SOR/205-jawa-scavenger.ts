// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 28c36ea2225ca896
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9859536518',
    title: 'Jawa Scavenger',
    translatedTitles: { de: 'Jawa-Schrottsammler', es: 'Chatarrero jawa', fr: 'Récupérateur Jawa', it: 'Jawa Saccheggiatore' },
    type: 'unit',
    cost: 1,
    power: 2,
    hp: 1,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['fringe', 'jawa'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SOR', number: 205 },
    ],
});
