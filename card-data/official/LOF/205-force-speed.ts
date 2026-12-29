// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 92c8fa1dbb09ae97
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6551214763',
    title: 'Force Speed',
    translatedTitles: { de: 'Macht-Tempo', es: 'Velocidad de la Fuerza', fr: 'Vitesse de Force', it: 'Velocità della Forza' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['force'],
    keywords: [],
    text: 'Attack with a unit. For this attack, it gains: "On Attack: Return any number of non-Cunning (non-unique) upgrades attached to the defending unit to their owners\' hands."',
    printings: [
        { set: 'LOF', number: 205 },
    ],
});
