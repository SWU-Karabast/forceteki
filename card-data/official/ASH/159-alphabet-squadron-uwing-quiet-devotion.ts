// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 263d1e12d5ceca57
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5203773671',
    title: 'Alphabet Squadron U-Wing',
    subtitle: 'Quiet Devotion',
    translatedTitles: { de: 'U-Flügler der Alphabet-Staffel', es: 'Ala–U del Escuadrón Alfabeto', fr: 'U-Wing de l\'Escadron Alphabet', it: 'Ala-U della Squadriglia Alphabet' },
    type: 'unit',
    unique: true,
    cost: 5,
    power: 5,
    hp: 6,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['rebel', 'transport', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen the regroup phase starts: Give an Advantage token to a unit.',
    printings: [
        { set: 'ASH', number: 159 },
    ],
});
