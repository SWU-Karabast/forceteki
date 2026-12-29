// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0725084eae32903d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9215774796',
    title: 'Fett\'s Firespray',
    subtitle: 'In Pursuit',
    translatedTitles: { de: 'Fetts Firespray', es: 'Firespray de Fett', fr: 'Firespray de Fett', it: 'Firespray di Fett' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 6,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Attack Ends: If the defending unit was defeated, create a Credit token.',
    printings: [
        { set: 'LAW', number: 252 },
    ],
});
