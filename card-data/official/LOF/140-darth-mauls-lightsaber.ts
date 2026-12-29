// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: fa60571fd7cb2ddf
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '2167393423',
    title: 'Darth Maul\'s Lightsaber',
    translatedTitles: { de: 'Darth Mauls Lichtschwert', es: 'Sable de luz de Darth Maul', fr: 'Sabre Laser de Dark Maul', it: 'Spada Laser di Darth Maul' },
    type: 'upgrade',
    unique: true,
    cost: 3,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'villainy'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['overwhelm'],
    text: 'Attach to a friendly non-Vehicle unit.\nWhen Played: If attached unit is Darth Maul, you may attack with him. For this attack, he gains Overwhelm and can\'t attack bases.',
    printings: [
        { set: 'LOF', number: 140 },
    ],
});
