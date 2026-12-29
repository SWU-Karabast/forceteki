// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3814727025593e8a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4308878136',
    title: 'Jabba\'s Rancor',
    subtitle: 'Snack Time!',
    translatedTitles: { de: 'Jabbas Rancor', es: 'Rancor de Jabba', fr: 'Rancor de Jabba', it: 'Rancor di Jabba' },
    type: 'unit',
    unique: true,
    cost: 7,
    power: 7,
    hp: 7,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['creature', 'underworld'],
    keywords: ['hidden'],
    text: 'Hidden (This unit can\'t be attacked if it was played this phase.)\nOn Attack: An opponent chooses a ground unit they control. You may deal 7 damage to that unit.',
    printings: [
        { set: 'LAW', number: 216 },
    ],
});
