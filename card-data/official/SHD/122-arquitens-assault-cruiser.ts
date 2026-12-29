// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 5f99bf45c6dbcca6
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '1086021299',
    title: 'Arquitens Assault Cruiser',
    translatedTitles: { de: 'Arquitens-Angriffskreuzer', es: 'Crucero de asalto clase Arquitens', fr: 'Croiseur d\'Assaut Arquitens', it: 'Incrociatore d\'Assalto Classe Arquitens' },
    type: 'unit',
    cost: 8,
    power: 7,
    hp: 8,
    arena: 'space',
    aspects: ['command'],
    traits: ['capital ship', 'vehicle'],
    keywords: ['ambush'],
    text: 'Ambush\nWhen Attack Ends:: If the defending non-leader unit was defeated, resource that unit (under your control).',
    printings: [
        { set: 'SHD', number: 122 },
    ],
});
