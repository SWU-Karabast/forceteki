// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: c87d7d035027a392
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9566815036',
    title: 'Darth Revan\'s Lightsabers',
    translatedTitles: { de: 'Darth Revans Lichtschwerter', es: 'Sables de luz de Darth Revan', fr: 'Sabres Laser de Dark Revan', it: 'Spade Laser di Darth Revan' },
    type: 'upgrade',
    unique: true,
    cost: 2,
    power: 0,
    hp: 0,
    aspects: ['villainy'],
    traits: ['item', 'lightsaber', 'weapon'],
    keywords: ['grit'],
    text: 'Attach to a non-Vehicle unit.\nIf attached unit is a Sith, it gains Grit.',
    printings: [
        { set: 'LOF', number: 238 },
    ],
});
