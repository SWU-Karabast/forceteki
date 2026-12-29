// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 93d850360c609b81
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0414253215',
    title: 'General\'s Blade',
    translatedTitles: { de: 'Schwert des Generals', es: 'Sable de general', fr: 'Sabre de Général', it: 'Spada da Generale' },
    type: 'upgrade',
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['command'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is a Jedi, it gains: “On Attack: The next unit you play this phase costs 2 resources less.”',
    printings: [
        { set: 'TWI', number: 121 },
    ],
});
