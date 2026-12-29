// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 13d632fae8a7c466
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2964276290',
    title: 'Trap Field',
    translatedTitles: { de: 'Fallenzone', es: 'Zona con trampas', fr: 'Zone Piégée', it: 'Trappola di Reti' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'heroism'],
    traits: ['fortification'],
    keywords: ['fortify'],
    text: 'Fortify (Attach this to your base, not a unit.)\nWhen a non-leader ground unit enters play (including token units): You may defeat this upgrade. If you do, deal 3 damage to that unit.',
    printings: [
        { set: 'HMW', number: 171 },
    ],
});
