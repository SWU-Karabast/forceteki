// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 88dacf28304a3638
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8200426759',
    title: 'The Client',
    subtitle: 'Please Lower Your Blaster',
    translatedTitles: { de: 'Der Klient', es: 'El cliente', fr: 'Le Client', it: 'Cliente' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 4,
    hp: 4,
    arena: 'ground',
    aspects: ['cunning', 'villainy'],
    traits: ['imperial', 'official'],
    keywords: ['shielded'],
    text: 'Action [Exhaust]: If you created a token this phase, exhaust an enemy unit.',
    deployBox: 'Shielded (When you deploy this leader, give him a Shield token.)\nOn Attack: If you created a token this phase, exhaust an enemy unit.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LAW', number: 16 },
    ],
});
