// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 68abd88d18a9f3b2
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0545149763',
    title: 'Jedi Trials',
    translatedTitles: { de: 'Jedi-Prüfungen', es: 'Pruebas jedi', fr: 'Épreuves Jedi', it: 'Prove Jedi' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['heroism', 'vigilance'],
    traits: ['jedi', 'learned'],
    keywords: [],
    text: 'Attach to a Force unit.\nAttached unit gains: “On Attack: Give an Experience token to this unit.”\nWhile attached unit has 4 or more upgrades on it, it gains the Jedi trait.',
    printings: [
        { set: 'LOF', number: 52 },
    ],
});
