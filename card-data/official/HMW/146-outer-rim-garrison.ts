// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 347d43fa744466bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1931559358',
    title: 'Outer Rim Garrison',
    translatedTitles: { de: 'Garnisonstrupp aus dem Outer Rim', es: 'Guarnición del Borde Exterior', fr: 'Garnison de la Bordure Extérieure', it: 'Guarnigione dell\'Orlo Esterno' },
    type: 'unit',
    cost: 7,
    power: 6,
    hp: 6,
    arena: 'ground',
    aspects: ['command'],
    traits: ['clone', 'republic', 'trooper', 'twi\'lek'],
    keywords: ['ambush', 'overwhelm'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'HMW', number: 146 },
    ],
});
