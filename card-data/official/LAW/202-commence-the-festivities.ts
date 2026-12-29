// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2e7aca1b0cfa592b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6225072830',
    title: 'Commence the Festivities',
    translatedTitles: { de: 'Das Rennen möge beginnen', es: 'Que comience la celebración', fr: 'Débuter les Festivités', it: 'Via ai Festeggiamenti' },
    type: 'event',
    cost: 1,
    aspects: ['aggression'],
    traits: ['plan'],
    keywords: ['saboteur'],
    text: 'Attack with a unit. It gains Saboteur for this attack. If you control fewer resources than an opponent, it gets +2/+0 for this attack.',
    printings: [
        { set: 'LAW', number: 202 },
    ],
});
