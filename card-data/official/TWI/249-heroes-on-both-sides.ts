// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6d700862c507892d
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5610901450',
    title: 'Heroes on Both Sides',
    translatedTitles: { de: 'Helden auf beiden Seiten', es: 'Héroes en ambos bandos', fr: 'Héros des Deux Camps', it: 'Eroi da Ambo gli Schieramenti' },
    type: 'event',
    cost: 2,
    aspects: ['heroism'],
    traits: ['republic', 'separatist'],
    keywords: ['saboteur'],
    text: 'Choose up to 1 Republic unit and up to 1 Separatist unit. Give each chosen unit +2/+2 and Saboteur for this phase. (When either of those units attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'TWI', number: 249 },
    ],
});
