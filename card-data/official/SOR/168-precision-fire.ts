// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 470ccb2757edffba
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9210902604',
    title: 'Precision Fire',
    translatedTitles: { de: 'Präzisionsfeuer', es: 'Fuego de precisión', fr: 'Tir de Précision', it: 'Fuoco di Precisione' },
    type: 'event',
    cost: 1,
    aspects: ['aggression'],
    traits: ['tactic'],
    keywords: ['saboteur'],
    text: 'Attack with a unit. It gains Saboteur for this attack. If it\'s a TROOPER, it also gets +2/+0 for this attack. (Ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'SOR', number: 168 },
    ],
});
