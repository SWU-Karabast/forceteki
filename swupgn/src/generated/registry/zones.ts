// GENERATED from schema/ and registry/ — do not edit

export const zones = [
    {
        "name": "deck",
        "meaning": "The draw pile (only temporary looked-at entities).",
        "ownerSees": "count",
        "opponentSees": "count",
        "inPlay": false
    },
    {
        "name": "hand",
        "meaning": "A hand.",
        "ownerSees": "known",
        "opponentSees": "count",
        "inPlay": false
    },
    {
        "name": "resource",
        "meaning": "The resource row.",
        "ownerSees": "known",
        "opponentSees": "anonymous",
        "inPlay": true
    },
    {
        "name": "ground",
        "meaning": "The ground arena.",
        "ownerSees": "known",
        "opponentSees": "public",
        "inPlay": true
    },
    {
        "name": "space",
        "meaning": "The space arena.",
        "ownerSees": "known",
        "opponentSees": "public",
        "inPlay": true
    },
    {
        "name": "discard",
        "meaning": "The discard pile.",
        "ownerSees": "known",
        "opponentSees": "public",
        "inPlay": false
    },
    {
        "name": "base",
        "meaning": "The base zone: base, undeployed leader, Fortify upgrades.",
        "ownerSees": "known",
        "opponentSees": "public",
        "inPlay": true
    },
    {
        "name": "captured",
        "meaning": "Held under a unit or base (parent is the captor, rel is captured).",
        "ownerSees": "known",
        "opponentSees": "public",
        "inPlay": false
    },
    {
        "name": "setAside",
        "meaning": "Outside the game.",
        "ownerSees": "known",
        "opponentSees": "public",
        "inPlay": false
    }
];
