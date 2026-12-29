// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3136298d8f07286e
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4824842849',
    title: 'Subjugating Starfighter',
    translatedTitles: { de: 'Unterjochender Sternenjäger', es: 'Caza estelar subyugador', fr: 'Chasseur Subjuguant', it: 'Astrocaccia Soggiogatore' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 3,
    arena: 'space',
    aspects: ['command'],
    traits: ['fighter', 'separatist', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush (When you play this unit, it may attack an enemy unit.)\nWhen Played: If you have the initiative, create a Battle Droid token.',
    printings: [
        { set: 'TWI', number: 112 },
    ],
});
