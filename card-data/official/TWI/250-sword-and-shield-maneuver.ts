// Written by `npm run fetch-cards`. Do not edit: correct a card in card-data/patches instead.
// checksum: 0c7fb838e4235840
import { defineCard } from '../../defineCard';

export default defineCard({
    id: '8719468890',
    title: 'Sword and Shield Maneuver',
    translatedTitles: { de: '„Schwert und Schild“-Manöver', es: 'Maniobra de espada y escudo', fr: 'Manœuvre Épée et Bouclier', it: 'Manovra Spada e Scudo' },
    type: 'event',
    cost: 2,
    aspects: ['heroism'],
    traits: ['jedi', 'republic', 'tactic'],
    keywords: ['raid', 'sentinel'],
    text: 'Give each friendly Trooper unit Raid 1 for this phase.\nGive each friendly Jedi unit Sentinel for this phase.',
    printings: [
        { set: 'TWI', number: 250 },
    ],
});
