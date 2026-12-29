// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5b25b3bea5168008
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7157450235',
    title: 'Mid Rim Sharpshooter',
    translatedTitles: { de: 'Scharfschütze aus dem Mid Rim', es: 'Francotirador del Borde Intermedio', fr: 'Tireur d\'Élite de la Bordure Médiane', it: 'Tiratore Scelto dell\'Orlo Intermedio' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 3,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['underworld'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nWhen Played: You may pay 1 resource. If you do, an opponent discards a card from their hand.',
    printings: [
        { set: 'LAW', number: 193 },
    ],
});
