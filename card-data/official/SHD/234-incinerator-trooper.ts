// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 83256e8e82e8b5f5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4328408486',
    title: 'Incinerator Trooper',
    translatedTitles: { de: 'Flammenwerfer-Truppler', es: 'Soldado con incinerador', fr: 'Trooper Incinérateur', it: 'Assaltatore Inceneritore' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['imperial', 'trooper'],
    keywords: [],
    text: 'While attacking, this unit deals combat damage before the defending unit. (If the defending unit is defeated, it deals no combat damage.)',
    printings: [
        { set: 'SHD', number: 234 },
    ],
});
