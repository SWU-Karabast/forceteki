// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: b093a51209b0f582
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9396057440',
    title: 'Kylo Ren\'s Command Shuttle',
    subtitle: 'Icon of Authority',
    translatedTitles: { de: 'Kylo Rens Kommandoshuttle', es: 'Lanzadera de mando de Kylo Ren', fr: 'Navette de Commandement de Kylo Ren', it: 'Navetta di Comando di Kylo Ren' },
    type: 'unit',
    unique: true,
    cost: 4,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['first order', 'transport', 'vehicle'],
    keywords: ['sentinel'],
    text: 'Each friendly ground unit with Sentinel gets +0/+2.',
    printings: [
        { set: 'SEC', number: 32 },
    ],
});
