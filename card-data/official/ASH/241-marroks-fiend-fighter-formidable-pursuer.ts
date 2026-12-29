// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 70ab0cb03de7e3ec
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2817799723',
    title: 'Marrok\'s Fiend Fighter',
    subtitle: 'Formidable Pursuer',
    translatedTitles: { de: 'Marroks RP82-Sternenjäger', es: 'Caza Diabólico de Marrok', fr: 'Chasseur Diabolique de Marrok', it: 'Caccia Fiend di Marrok' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 3,
    hp: 2,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['fighter', 'vehicle'],
    keywords: ['overwhelm', 'support'],
    text: 'Support\nOverwhelm\nThis unit gets +2/+0 while attacking a damaged unit.',
    printings: [
        { set: 'ASH', number: 241 },
    ],
});
