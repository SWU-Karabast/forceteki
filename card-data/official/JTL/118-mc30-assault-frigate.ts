// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 3c2ff68fadf05f17
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0756051511',
    title: 'MC30 Assault Frigate',
    translatedTitles: { de: 'MC30-Angriffsfregatte', es: 'Fragata de asalto MC30', fr: 'Frégate d\'Assaut MC30', it: 'Fregata d\'Assalto MC30' },
    type: 'unit',
    cost: 5,
    power: 5,
    hp: 5,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'rebel', 'vehicle'],
    keywords: ['overwhelm', 'raid'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nRaid 1 (This unit gets +1/+0 while attacking.)',
    printings: [
        { set: 'JTL', number: 118 },
    ],
});
