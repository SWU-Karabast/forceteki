// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 75eb351fbaaf0e17
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2761325938',
    title: 'Devastating Gunship',
    translatedTitles: { de: 'Verheerendes Kanonenboot', es: 'Cañonera devastadora', fr: 'Canonnière Dévastatrice', it: 'Cannoniera Devastatrice' },
    type: 'unit',
    cost: 5,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['droid', 'separatist', 'transport', 'vehicle'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)\nWhen Played: Defeat an enemy unit with 2 or less remaining HP.',
    printings: [
        { set: 'TWI', number: 36 },
    ],
});
