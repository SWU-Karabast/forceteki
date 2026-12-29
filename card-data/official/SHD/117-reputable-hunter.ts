// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 1fed3f4672ef7f18
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6905327595',
    title: 'Reputable Hunter',
    translatedTitles: { de: 'Angesehener Jäger', es: 'Cazador reputado', fr: 'Chasseur Réputé', it: 'Cacciatore Rispettabile' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['bounty hunter'],
    keywords: ['bounty'],
    text: 'If an enemy unit has a Bounty, this unit costs 1 resource less to play.',
    printings: [
        { set: 'SHD', number: 117 },
    ],
});
