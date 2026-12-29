// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 9758b646ad58468e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7936097828',
    title: 'Chancellor Palpatine',
    subtitle: 'I Am the Senate',
    translatedTitles: { de: 'Kanzler Palpatine', es: 'Canciller Palpatine', fr: 'Chancelier Palpatine', it: 'Cancelliere Palpatine' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['official', 'republic'],
    keywords: ['plot', 'sentinel'],
    text: 'When Played: If you control a leader unit, create 2 Spy tokens and give those tokens Sentinel for this phase.\nPlot',
    printings: [
        { set: 'SEC', number: 82 },
    ],
});
