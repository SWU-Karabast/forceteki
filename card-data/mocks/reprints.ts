// Upcoming printings of cards FFG has already published. Each adds its printing to the official card's, so the
// card keeps its data and its implementation. A set FFG does not have yet counts as the newest, so the printing
// becomes the card's setId. A card FFG has not published at all is a mock card instead (card-data/mocks/<SET>/).
//
// An entry: { internalName: 'luke-skywalker#faithful-friend', printing: { set: 'SKY', number: 300 } }

import { defineMockReprints } from '../defineCard';

export default defineMockReprints([
]);
