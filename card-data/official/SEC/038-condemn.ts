// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 170b830f56abae79
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3056375127',
    title: 'Condemn',
    translatedTitles: { de: 'Verurteilt', es: 'Condena', fr: 'Condamner', it: 'Condanna' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['vigilance', 'villainy'],
    traits: ['condition'],
    keywords: [],
    text: 'While attached unit is attacking, it gains: “On Attack: The defending player may disclose Vigilance Villainy. If they do, this unit gets –6/–0 for this attack” and loses all other abilities.',
    printings: [
        { set: 'SEC', number: 38 },
    ],
});
