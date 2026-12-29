// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6a3b40fc990219c9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7508489374',
    title: 'Wing Guard Security Team',
    translatedTitles: { de: 'Wolkenstadt-Sicherheitsteam', es: 'Equipo de seguridad de la Guardia Alada', fr: 'Équipe de Sécurité de la Garde Ailée', it: 'Squadra di Guardie di Sicurezza' },
    type: 'unit',
    cost: 6,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['vigilance'],
    traits: ['fringe', 'trooper'],
    keywords: ['sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nWhen Played: Give a Shield token to each of up to 2 Fringe units.',
    printings: [
        { set: 'JTL', number: 72 },
    ],
});
