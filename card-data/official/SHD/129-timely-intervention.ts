// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: eace4909eb08468f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '6847268098',
    title: 'Timely Intervention',
    translatedTitles: { de: 'Rasches Einschreiten', es: 'Intervención oportuna', fr: 'Intervention Opportune', it: 'Intervento Tempestivo' },
    type: 'event',
    cost: 1,
    aspects: ['command'],
    traits: ['tactic'],
    keywords: ['ambush', 'smuggle'],
    text: 'Play a unit from your hand. Give it Ambush for this phase. (When you play this unit, it may attack an enemy unit.)\nSmuggle [2 resources Command] (If this card is a resource, you may play it for its smuggle cost. Replace it with the top card of your deck.)',
    printings: [
        { set: 'SHD', number: 129 },
    ],
});
