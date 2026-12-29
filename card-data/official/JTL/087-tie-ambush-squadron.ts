// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7edd6732fcd25492
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0097256640',
    title: 'TIE Ambush Squadron',
    translatedTitles: { de: 'TIE-Staffel im Hinterhalt', es: 'Escuadrón TIE de emboscada', fr: 'Escadron de TIE Embusqué', it: 'Squadriglia di TIE Appostata' },
    type: 'unit',
    cost: 4,
    power: 2,
    hp: 3,
    arena: 'space',
    aspects: ['command', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played/When Defeated: Create a TIE Fighter token.',
    printings: [
        { set: 'JTL', number: 87 },
    ],
});
