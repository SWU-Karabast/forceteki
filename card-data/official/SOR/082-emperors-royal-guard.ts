// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 596dd073f045483e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1780978508',
    title: 'Emperor\'s Royal Guard',
    translatedTitles: { de: 'Imperiale Ehrengarde', es: 'Guardia Real del Emperador', fr: 'Garde Royal de l\'Empereur', it: 'Guardia Reale dell\'Imperatore' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['imperial'],
    keywords: ['sentinel'],
    text: 'While you control an OFFICIAL unit, this unit gains Sentinel.\nWhile you control Emperor Palpatine (as a leader or unit), this unit gets +0/+1.',
    printings: [
        { set: 'SOR', number: 82 },
    ],
});
