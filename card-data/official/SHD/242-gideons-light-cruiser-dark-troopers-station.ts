// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 4cc9de52c2344ebf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '5351496853',
    title: 'Gideon\'s Light Cruiser',
    subtitle: 'Dark Troopers\' Station',
    translatedTitles: { de: 'Gideons leichter Kreuzer', es: 'Crucero ligero de Gideon', fr: 'Croiseur Léger de Gideon', it: 'Incrociatore Leggero di Gideon' },
    type: 'unit',
    unique: true,
    cost: 8,
    power: 7,
    hp: 8,
    arena: 'space',
    aspects: ['villainy'],
    traits: ['capital ship', 'imperial', 'vehicle'],
    keywords: ['overwhelm'],
    text: 'Overwhelm (When attacking an enemy unit, deal excess damage to the opponent\'s base.)\nWhen Played: If you control Moff Gideon (as a leader or unit), play a Villainy unit that costs 3 or less from your hand or discard pile for free.',
    printings: [
        { set: 'SHD', number: 242 },
    ],
});
