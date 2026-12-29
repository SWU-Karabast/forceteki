// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 98197a804fc8489b
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6999668340',
    title: 'Droid Commando',
    translatedTitles: { de: 'Droidenkommando', es: 'Comando droide', fr: 'Commando Droïde', it: 'Droide Commando' },
    type: 'unit',
    cost: 3,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['droid', 'separatist', 'trooper'],
    keywords: ['ambush'],
    text: 'While you control another Separatist unit, this unit gains Ambush. (When you play this unit, it may attack an enemy unit.)',
    printings: [
        { set: 'TWI', number: 81 },
    ],
});
