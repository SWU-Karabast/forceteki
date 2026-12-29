// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0578ea4809ced1bc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6128668392',
    title: 'Ascension Cable',
    translatedTitles: { de: 'Kletterkabel', es: 'Cable de ascensión', fr: 'Câble Ascensionnel', it: 'Cavo da Ascensione' },
    type: 'upgrade',
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['cunning'],
    traits: ['item'],
    keywords: ['saboteur'],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains Saboteur. (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)',
    printings: [
        { set: 'LOF', number: 215 },
    ],
});
