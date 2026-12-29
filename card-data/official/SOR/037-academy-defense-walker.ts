// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ae2d46bacaaa570d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7596515127',
    title: 'Academy Defense Walker',
    translatedTitles: { de: 'Verteidigungsläufer der Akademie', es: 'Andador de defensa de la Academia', fr: 'Marcheur de Défense de l\'Académie', it: 'Camminatore Difensivo dell\'Accademia' },
    type: 'unit',
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'vehicle', 'walker'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Give an Experience token to each friendly damaged unit.',
    printings: [
        { set: 'SOR', number: 37 },
    ],
});
