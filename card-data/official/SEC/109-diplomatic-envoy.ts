// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 40e6c043c2764aaa
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8636880882',
    title: 'Diplomatic Envoy',
    translatedTitles: { de: 'Diplomatenfähre', es: 'Enviado diplomático', fr: 'Envoyé Diplomatique', it: 'Delegato Diplomatico' },
    type: 'unit',
    cost: 2,
    power: 2,
    hp: 2,
    arena: 'space',
    aspects: ['command'],
    traits: ['republic', 'transport', 'vehicle'],
    keywords: ['ambush'],
    text: 'When Played: You may disclose Command (reveal a card from your hand with this aspect icon). If you do, the next unit you play this phase gains Ambush for this phase.',
    printings: [
        { set: 'SEC', number: 109 },
    ],
});
