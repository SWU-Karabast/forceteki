// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 72217ceaf2d62fdc
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '3357344238',
    title: 'Third Sister',
    subtitle: 'Seething With Ambition',
    translatedTitles: { de: 'Dritte Schwester', es: 'La Tercera Hermana', fr: 'La Troisième Sœur', it: 'Terza Sorella' },
    type: 'leader',
    unique: true,
    cost: 5,
    power: 5,
    hp: 4,
    arena: 'ground',
    aspects: ['aggression', 'villainy'],
    traits: ['force', 'imperial', 'inquisitor'],
    keywords: ['hidden'],
    text: 'Action [Exhaust]: Play a unit from your hand. It gains Hidden for this phase. (It can\'t be attacked for this phase unless it has Sentinel.)',
    deployBox: 'Hidden (This unit can\'t be attacked if she was deployed this phase.)\nOn Attack: The next unit you play this phase gains Hidden for this phase.',
    epicAction: 'Epic Action: If you control 5 or more resources, deploy this leader.',
    printings: [
        { set: 'LOF', number: 10 },
    ],
});
