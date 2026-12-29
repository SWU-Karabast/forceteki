// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2f46c48b5ae2f9ab
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4593742143',
    title: 'Saw Gerrera\'s U-Wing',
    subtitle: 'Breaking the Rules',
    translatedTitles: { de: 'Saw Gerreras U-Flügler', es: 'Ala-U de Saw Gerrera', fr: 'U-Wing de Saw Gerrera', it: 'Ala-U di Saw Gerrera' },
    type: 'unit',
    unique: true,
    cost: 6,
    power: 4,
    hp: 8,
    arena: 'space',
    aspects: ['aggression'],
    traits: ['fighter', 'rebel', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur\nWhen Attack Ends: If this unit survived, you may attack with another Aggression unit.',
    printings: [
        { set: 'SEC', number: 174 },
    ],
});
