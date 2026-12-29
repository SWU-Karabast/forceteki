// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 703f36717ab652e3
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '9242248347',
    title: 'Nemik\'s Manifesto',
    translatedTitles: { de: 'Nemiks Manifest', es: 'Manifiesto de Nemik', fr: 'Manifeste de Nemik', it: 'Manifesto di Nemik' },
    type: 'upgrade',
    unique: true,
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'heroism'],
    traits: ['item', 'rebel'],
    keywords: [],
    text: 'Attach to a non-Vehicle unit.\nAttached unit gains the Rebel trait and: “When Defeated: Deal 1 damage to each enemy base for each other friendly Rebel unit.”',
    printings: [
        { set: 'SEC', number: 156 },
    ],
});
