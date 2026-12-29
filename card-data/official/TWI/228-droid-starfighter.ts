// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c98467dd2e66a24c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4050810437',
    title: 'Droid Starfighter',
    translatedTitles: { de: 'Droiden-Sternenjäger', es: 'Caza estelar droide', fr: 'Chasseur Droïde', it: 'Astrocaccia Droide' },
    type: 'unit',
    cost: 1,
    power: 1,
    hp: 2,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['droid', 'fighter', 'separatist', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TWI', number: 228 },
    ],
});
