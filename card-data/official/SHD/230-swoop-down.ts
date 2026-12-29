// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 28b65235ad340676
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4663781580',
    title: 'Swoop Down',
    translatedTitles: { de: 'Tiefflug', es: 'Ataque en picado', fr: 'Descente en Piqué', it: 'Assalto in Picchiata' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['tactic'],
    keywords: ['saboteur'],
    text: 'Attack with a space unit. It gains Saboteur and can attack ground units for this attack. If it attacks a ground unit, it gets +2/+0 and the defending unit gets –2/–0 for this attack.',
    printings: [
        { set: 'SHD', number: 230 },
    ],
});
