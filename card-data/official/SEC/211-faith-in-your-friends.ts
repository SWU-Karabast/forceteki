// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5fb9352221bb5c33
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3851348876',
    title: 'Faith in Your Friends',
    translatedTitles: { de: 'Vertrauen in deine Freunde', es: 'Fe en tus amigos', fr: 'Avoir Foi en Ses amis', it: 'Fiducia Nei Tuoi Amici' },
    type: 'event',
    cost: 2,
    aspects: ['cunning', 'heroism'],
    traits: ['gambit'],
    keywords: [],
    text: 'Search the top 3 cards of your deck for a card and draw it. Then, you may disclose Cunning Cunning Cunning Heroism Heroism (reveal cards from your hand with these aspect icons among them). If you do, create 2 Spy tokens.',
    printings: [
        { set: 'SEC', number: 211 },
    ],
});
