// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 631b167fcac6f7aa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6954704048',
    title: 'Heroic Sacrifice',
    translatedTitles: { de: 'Heldenhaftes Opfer', es: 'Sacrificio heroico', fr: 'Sacrifice Héroïque', it: 'Sacrificio Eroico' },
    type: 'event',
    cost: 1,
    aspects: ['aggression', 'heroism'],
    traits: ['tactic'],
    keywords: [],
    text: 'Draw a card, then attack with a unit. For this attack, it gets +2/+0 and gains: “When Attack Ends: If this unit dealt combat damage, Defeat this unit.”',
    printings: [
        { set: 'SOR', number: 150 },
    ],
});
