// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 510260b16f08f16c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5412384703',
    title: 'Royal Security Fighter',
    translatedTitles: { de: 'Jäger der Königlichen Sicherheitskräfte', es: 'Caza de la Fuerza de Seguridad Real', fr: 'Chasseur de la Sécurité Royale', it: 'Caccia della Sicurezza Reale' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['fighter', 'naboo', 'vehicle'],
    keywords: ['grit'],
    text: 'Grit (This unit gets +1/+0 for each damage on it.)',
    printings: [
        { set: 'JTL', number: 61 },
    ],
});
