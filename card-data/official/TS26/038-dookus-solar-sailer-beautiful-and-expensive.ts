// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6df5636dd69da7bd
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5179344355',
    title: 'Dooku\'s Solar Sailer',
    subtitle: 'Beautiful and Expensive',
    translatedTitles: { de: 'Dookus Solarsegler', es: 'Velero solar de Dooku', fr: 'Voilier Solaire de Dooku', it: 'Veliero Solare di Dooku' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 4,
    arena: 'space',
    aspects: ['vigilance', 'villainy'],
    traits: ['separatist', 'transport', 'vehicle'],
    keywords: [],
    text: 'When Played/On Attack: If a base was healed this phase, give an Experience token to another Separatist unit.',
    printings: [
        { set: 'TS26', number: 38 },
    ],
});
