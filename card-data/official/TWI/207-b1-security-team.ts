// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f9bbffe8ca1c6e7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6257858302',
    title: 'B1 Security Team',
    translatedTitles: { de: 'B1-Sicherheitsteam', es: 'Equipo de seguridad de droides B1', fr: 'Équipe de Sécurité B1', it: 'Squadra di Sicurezza B1' },
    type: 'unit',
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'ground',
    aspects: ['cunning'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)',
    printings: [
        { set: 'TWI', number: 207 },
        { set: 'IC27', number: 170 },
    ],
});
