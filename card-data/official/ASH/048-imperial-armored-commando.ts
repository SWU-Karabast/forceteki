// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7f90085e22c65b84
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3962920521',
    title: 'Imperial Armored Commando',
    translatedTitles: { de: 'Imperiale Superkommandos', es: 'Comando acorazado imperial', fr: 'Commando Blindé Impérial', it: 'Commando Corazzato Imperiale' },
    type: 'unit',
    cost: 4,
    power: 4,
    hp: 3,
    arena: 'ground',
    aspects: ['vigilance', 'villainy'],
    traits: ['imperial', 'trooper'],
    keywords: ['sentinel', 'shielded'],
    text: 'Sentinel (Enemy units in this arena must attack a Sentinel when they attack you.)\nShielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'ASH', number: 48 },
    ],
});
