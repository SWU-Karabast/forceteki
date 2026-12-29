// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0340a2854b183630
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0026166404',
    title: 'Chancellor Palpatine',
    subtitle: 'Playing Both Sides',
    translatedTitles: { de: 'Darth Sidious', es: 'Darth Sidious', fr: 'Chancelier Palpatine', it: 'Darth Sidious' },
    type: 'leader',
    unique: true,
    cost: 0,
    power: 0,
    hp: 0,
    aspects: ['cunning', 'heroism', 'villainy'],
    traits: ['official', 'republic'],
    keywords: [],
    text: 'This leader starts the game with this side faceup.\nAction [Exhaust]: If a friendly Heroism unit was defeated this phase, draw a card, heal 2 damage from your base, then flip this leader.',
    deployBox: 'Action [Exhaust]: If you played a Villainy card this phase, create a Clone Trooper token, deal 2 damage to each enemy base, then flip this leader.',
    printings: [
        { set: 'TWI', number: 17 },
    ],
});
