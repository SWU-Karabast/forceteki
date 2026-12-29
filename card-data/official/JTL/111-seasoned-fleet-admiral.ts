// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 46e820bd833d6f4f
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8247495024',
    title: 'Seasoned Fleet Admiral',
    translatedTitles: { de: 'Erfahrener Flottenadmiral', es: 'Almirante experimentado', fr: 'Amiral de Flotte Chevronné', it: 'Ammiraglio di Flotta Veterano' },
    type: 'unit',
    cost: 2,
    power: 1,
    hp: 4,
    arena: 'ground',
    aspects: ['command'],
    traits: ['official', 'rebel', 'twi\'lek'],
    keywords: ['raid'],
    text: 'Raid 1\nWhen an opponent draws 1 or more cards during the action phase: You may give an Experience token to a unit.',
    printings: [
        { set: 'JTL', number: 111 },
    ],
});
