// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 7722295fd36382c9
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '0866321455',
    title: 'Smuggler\'s Aid',
    translatedTitles: { de: 'Geschmuggelte Hilfsgüter', es: 'Ayuda de un contrabandista', fr: 'Aide des Contrebandiers', it: 'Aiuto del Contrabbandiere' },
    type: 'event',
    cost: 1,
    aspects: ['heroism'],
    traits: ['supply'],
    keywords: ['smuggle'],
    text: 'Heal 3 damage from your base.\nSmuggle [3 resources Heroism] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 252 },
    ],
});
