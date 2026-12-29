// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 6771a801294619c5
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7922308768',
    title: 'Valiant Assault Ship',
    translatedTitles: { de: 'Tapferes Angriffsschiff', es: 'Nave de asalto audaz', fr: 'Vaisseau d\'Assaut Audacieux', it: 'Nave d\'Assalto Classe Valiant' },
    type: 'unit',
    cost: 4,
    power: 3,
    hp: 4,
    arena: 'space',
    aspects: ['aggression', 'heroism'],
    traits: ['fringe', 'transport', 'vehicle'],
    keywords: ['saboteur'],
    text: 'Saboteur (When this unit attacks, ignore Sentinel and defeat the defender\'s Shields.)\nOn Attack: If the defending player controls more resources than you, this unit gets +2/+0 for this attack.',
    printings: [
        { set: 'SHD', number: 151 },
    ],
});
