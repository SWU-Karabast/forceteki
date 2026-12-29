// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 54d0d5e5215853fa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4643489029',
    title: 'Palpatine\'s Return',
    translatedTitles: { de: 'Palpatines Rückkehr', es: 'El regreso de Palpatine', fr: 'Retour de Palpatine', it: 'Palpatine È Tornato' },
    type: 'event',
    cost: 6,
    aspects: ['command', 'villainy'],
    traits: ['force', 'plan'],
    keywords: [],
    text: 'Play a unit from your discard pile. It costs 6 resources less. If it\'s a Force unit, it costs 8 resources less instead.',
    printings: [
        { set: 'SHD', number: 94 },
    ],
});
