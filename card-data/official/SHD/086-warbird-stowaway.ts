// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 54dc28320be96974
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8305828130',
    title: 'Warbird Stowaway',
    translatedTitles: { de: 'Blinder Passagier der Warbird-Gang', es: 'Polizón de las Aves de Guerra', fr: 'Passager Clandestin Warbird', it: 'Clandestino dei Warbird' },
    type: 'unit',
    cost: 3,
    power: 2,
    hp: 3,
    arena: 'ground',
    aspects: ['command', 'villainy'],
    traits: ['underworld'],
    keywords: ['smuggle'],
    text: 'While you have the initiative, this unit gets +2/+0.\nSmuggle [4 resources Command Villainy] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 86 },
    ],
});
