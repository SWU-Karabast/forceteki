// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: a349496f039a207c
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0523973552',
    title: 'I Am Your Father',
    translatedTitles: { de: 'Ich bin dein Vater', es: 'Yo soy tu padre', fr: 'Je Suis Ton Père', it: 'Io Sono Tuo Padre' },
    type: 'event',
    cost: 3,
    aspects: ['villainy'],
    traits: ['gambit'],
    keywords: [],
    text: 'Deal 7 damage to an enemy unit unless its controller says "no." If they do, draw 3 cards.',
    printings: [
        { set: 'SOR', number: 233 },
        { set: 'IC27', number: 185 },
    ],
});
