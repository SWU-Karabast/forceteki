// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: da374087c11f6478
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '4085341914',
    title: 'Heroic Resolve',
    translatedTitles: { de: 'Heldenhafte Entschlossenheit', es: 'Determinación heroica', fr: 'Détermination Héroïque', it: 'Determinazione Eroica' },
    type: 'upgrade',
    cost: 1,
    power: 0,
    hp: 0,
    aspects: ['aggression', 'heroism'],
    traits: ['innate'],
    keywords: ['overwhelm'],
    text: 'Attached unit gains: “Action [2 resources, defeat a Heroic Resolve on this unit]: Attack with this unit. It gets +4/+0 and gains Overwhelm for this attack.”',
    printings: [
        { set: 'SHD', number: 155 },
    ],
});
