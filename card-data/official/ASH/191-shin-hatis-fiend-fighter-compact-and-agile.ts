// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4f088826e5e4159f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0834554190',
    title: 'Shin Hati\'s Fiend Fighter',
    subtitle: 'Compact and Agile',
    translatedTitles: { de: 'Shin Hatis RP82-Sternenjäger', es: 'Caza Diabólico de Shin Hati', fr: 'Chasseur Diabolique de Shin Hati', it: 'Caccia Fiend di Shin Hati' },
    type: 'unit',
    unique: true,
    cost: 2,
    power: 3,
    hp: 1,
    arena: 'space',
    aspects: ['cunning', 'villainy'],
    traits: ['fighter', 'vehicle'],
    keywords: [],
    text: 'When Defeated: You may give 2 Advantage tokens to a unit. If this unit wasn\'t defeated by combat damage, you may give 3 Advantage tokens to that unit instead.',
    printings: [
        { set: 'ASH', number: 191 },
    ],
});
