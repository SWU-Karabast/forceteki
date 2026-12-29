// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3fcfca0b0a870fc0
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7854998071',
    title: 'Republic Aurek Starfighter',
    translatedTitles: { de: 'Aurek-Sternenjäger der Republik', es: 'Caza estelar Aurek de la República', fr: 'Chasseur Aurek de la République', it: 'Astrocaccia Aurek della Repubblica' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['fighter', 'republic', 'vehicle'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'SEC', number: 166 },
    ],
});
