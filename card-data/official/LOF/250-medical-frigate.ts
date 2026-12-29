// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 961687f88f66e6f7
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6503652883',
    title: 'Medical Frigate',
    translatedTitles: { de: 'Lazarettfregatte', es: 'Fragata médica', fr: 'Frégate Médicale', it: 'Fregata Medica' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 6,
    arena: 'space',
    aspects: ['heroism'],
    traits: ['capital ship', 'republic', 'vehicle'],
    keywords: [],
    text: 'On Attack: You may heal 2 damage from another unit.',
    printings: [
        { set: 'LOF', number: 250 },
        { set: 'IC27', number: 191 },
    ],
});
