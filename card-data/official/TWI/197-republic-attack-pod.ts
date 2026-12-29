// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: ca97745ab2b9ac44
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2443835595',
    title: 'Republic Attack Pod',
    translatedTitles: { de: 'Angriffspod der Republik', es: 'AT-AP de la República', fr: 'Nacelle d\'Attaque de la République', it: 'AT-AP della Repubblica' },
    type: 'unit',
    cost: 6,
    power: 6,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['republic', 'vehicle', 'walker'],
    keywords: [],
    text: 'If you control 3 or more units, this unit costs 1 resource less to play.',
    printings: [
        { set: 'TWI', number: 197 },
    ],
});
