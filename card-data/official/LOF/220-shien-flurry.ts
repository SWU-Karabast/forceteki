// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5e5c28e282cd748a
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '7981459508',
    title: 'Shien Flurry',
    translatedTitles: { de: 'Shien-Wirbel', es: 'Brío de shien', fr: 'Enchaînement Shien', it: 'Turbine Shien' },
    type: 'event',
    cost: 1,
    aspects: ['cunning'],
    traits: ['learned'],
    keywords: ['ambush'],
    text: 'Play a Force unit from your hand (paying its cost). It gains Ambush for this phase. The next time it would be dealt damage this phase, prevent 2 of that damage.',
    printings: [
        { set: 'LOF', number: 220 },
    ],
});
