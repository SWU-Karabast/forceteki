// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5131422afc042b5b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0506599569',
    title: 'Defoliator Tank',
    translatedTitles: { de: 'Entlaubungspanzer', es: 'Tanque desforestador', fr: 'Tank Defoliator', it: 'Carro Defogliante' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 6,
    arena: 'ground',
    aspects: ['villainy'],
    traits: ['separatist', 'tank', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm\nOn Attack: If the defending unit isn\'t a Droid or Vehicle, you may pay 2 resources. If you do, give 2 Weakness tokens to it.',
    printings: [
        { set: 'HMW', number: 248 },
    ],
});
