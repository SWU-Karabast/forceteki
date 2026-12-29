// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 2501ea29040fea22
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6801123100',
    title: 'Improvised Identity',
    translatedTitles: { de: 'Improvisierte Identität', es: 'Disfraz improvisado', fr: 'Identité Improvisée', it: 'Identità Improvvisata' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['cunning'],
    traits: ['gambit'],
    keywords: [],
    text: 'Attach to a ground unit.\nAttached unit gains: “Action: Search the top 3 cards of your deck for a ground unit and discard it. Then, you may attack with this unit. For this attack, this unit gains the discarded unit\'s abilities. Use this ability only once each round.”',
    printings: [
        { set: 'ASH', number: 230 },
    ],
});
