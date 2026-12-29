// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0d081c13560035a3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0494529513',
    title: 'Shielded Hauler',
    translatedTitles: { de: 'Abgeschirmter Frachtschlepper', es: 'Carguero blindado', fr: 'Cargo Renforcé', it: 'Trasportatore Schermato' },
    type: 'unit',
    cost: 5,
    power: 4,
    hp: 5,
    arena: 'space',
    aspects: ['vigilance'],
    traits: ['transport', 'underworld', 'vehicle'],
    keywords: ['shielded'],
    text: 'Shielded (When you play this unit, give a Shield token to it.)',
    printings: [
        { set: 'LAW', number: 122 },
    ],
});
