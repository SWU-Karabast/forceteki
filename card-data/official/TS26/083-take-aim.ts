// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: f2a299761d2ae8d9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6349103776',
    title: 'Take Aim',
    translatedTitles: { de: 'Geht in Schussposition', es: 'Apuntar', fr: 'Mettre en Joue', it: 'Prendere la Mira' },
    type: 'event',
    cost: 3,
    aspects: ['cunning'],
    traits: ['tactic'],
    keywords: ['saboteur'],
    text: 'This event costs 1 resource less to play for each friendly leader unit.\nAttack with a unit. It gets +2/+0 and gains Saboteur for this attack. (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TS26', number: 83 },
    ],
});
