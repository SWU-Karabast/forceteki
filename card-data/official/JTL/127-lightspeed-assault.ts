// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7baaa09804f61ed8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8606123385',
    title: 'Lightspeed Assault',
    translatedTitles: { de: 'Rammen mit Lichtgeschwindigkeit', es: 'Embestida a la velocidad de la luz', fr: 'Assaut Supraluminique', it: 'Assalto a Velocità Luce' },
    type: 'event',
    cost: 2,
    aspects: ['command'],
    traits: ['gambit'],
    keywords: [],
    text: 'Defeat a friendly space unit and deal damage equal to its power to an enemy space unit. If you do, deal indirect damage equal to the enemy unit\'s power to its controller.',
    printings: [
        { set: 'JTL', number: 127 },
    ],
});
