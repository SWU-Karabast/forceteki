// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a9faed499a2f3c28
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3414562805',
    title: 'Charged with Corruption',
    translatedTitles: { de: 'Wegen Korruption angeklagt', es: 'Acusación de corrupción', fr: 'Accusé de Corruption', it: 'Accusa di Corruzione' },
    type: 'event',
    cost: 3,
    aspects: ['command'],
    traits: ['law'],
    keywords: [],
    text: 'You may disclose Command Command (reveal cards from your hand with these aspect icons among them). If you do, a friendly unit captures an enemy non-leader unit. (Put the captured card facedown under that unit until that unit leaves play.)',
    printings: [
        { set: 'SEC', number: 127 },
    ],
});
