// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 885317b33de73d7f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3503780024',
    title: 'Outlaw Corona',
    translatedTitles: { de: 'Corona-Fregatte der Gesetzlosen', es: 'Corona de forajidos', fr: 'Corona Hors-la-loi', it: 'Corona Fuorilegge' },
    type: 'unit',
    cost: 3,
    power: 3,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'underworld', 'vehicle'],
    keywords: ['bounty'],
    text: 'Bounty — Resource the top card of your deck. (When this unit is defeated or captured, your opponent collects its bounty.)',
    printings: [
        { set: 'SHD', number: 116 },
    ],
});
