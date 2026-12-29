// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a02c4788654bf5b6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8195968327',
    title: 'Victor Squadron',
    subtitle: 'In Attack Formation',
    translatedTitles: { de: 'Victor-Staffel', es: 'Escuadrón Victor', fr: 'Escadron Victor', it: 'Squadriglia Victor' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['fighter', 'imperial', 'vehicle'],
    keywords: [],
    text: 'This unit enters play ready.',
    printings: [
        { set: 'HMW', number: 203 },
    ],
});
