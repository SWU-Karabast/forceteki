// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 35ddaf1e22fa77d8
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5896817672',
    title: 'Headhunting',
    translatedTitles: { de: 'Jagdpartie', es: 'De cacería', fr: 'Chasser des Têtes', it: 'A Caccia di Teste' },
    type: 'event',
    cost: 2,
    aspects: ['aggression', 'villainy'],
    traits: ['tactic'],
    keywords: [],
    text: 'Attack with up to 3 units (one at a time). They can\'t attack bases for these attacks. Each Bounty Hunter that attacks this way gets +2/+0 for its attack.',
    printings: [
        { set: 'SHD', number: 145 },
    ],
});
