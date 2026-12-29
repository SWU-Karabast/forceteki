// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 62c49bbe93a39035
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5863566876',
    title: 'The Chieftain',
    subtitle: 'Here Since the Oceans Dried',
    translatedTitles: { de: 'Der Häuptling', es: 'El jefe de la tribu', fr: 'Le Chef', it: 'Capotribù' },
    type: 'unit',
    unique: true,
    cost: 3,
    power: 2,
    hp: 5,
    arena: 'ground',
    aspects: ['cunning', 'heroism'],
    traits: ['tusken'],
    keywords: ['raid'],
    text: 'This unit gains Raid 1 for each other friendly Tusken unit.\nWhile a friendly Tusken unit is defending, it gets +1/+0 for each Raid it has.',
    printings: [
        { set: 'HMW', number: 212 },
    ],
});
