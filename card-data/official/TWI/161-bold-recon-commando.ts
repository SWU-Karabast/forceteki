// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1174fee20753a41e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3600744650',
    title: 'Bold Recon Commando',
    translatedTitles: { de: 'Mutiges Aufklärungskommando', es: 'Comando de reconocimiento audaz', fr: 'Audacieux Commando de Reconnaissance', it: 'Commando Ricognitore Audace' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TWI', number: 161 },
    ],
});
