// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f46ae28845e6063
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6411224332',
    title: 'Cruel Commandos',
    translatedTitles: { de: 'Brutale Kommandoeinheit', es: 'Comando cruel', fr: 'Commandos Cruels', it: 'Commando Crudeli' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['clone', 'republic', 'trooper'],
    keywords: ['overwhelm', 'sentinel'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nOverwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)',
    printings: [
        { set: 'SEC', number: 86 },
    ],
});
