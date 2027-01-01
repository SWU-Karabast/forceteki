// The names a spec's `context` gives a card (GameStateBuilder.js): its title, and its title and subtitle, in camel
// case (`lukeSkywalker`, `lukeSkywalkerFaithfulFriend`). `fetch-cards` uses them too, to list the renames a spec needs
// when a mock's card turns out to have another name (scripts/cardData/implementationIds.ts).

/** Converts an internalName into one or two property names, depending on whether there is a subtitle */
export function internalNameToPropertyNames(internalName: string): string[] {
    const [title, subtitle] = internalName.split('#');

    const internalNames = subtitle ? [title, title + '-' + subtitle] : [title];

    const propertyNames: string[] = [];
    for (const name of internalNames) {
        const internalNameWords = name.split('-');

        let propertyName = internalNameWords[0];
        if (propertyName[0] >= '0' && propertyName[0] <= '9') {
            propertyName = '_' + propertyName;
        }

        for (const word of internalNameWords.slice(1)) {
            const uppercasedWord = word[0].toUpperCase() + word.slice(1);
            propertyName += uppercasedWord;
        }

        propertyNames.push(propertyName);
    }

    return propertyNames;
}
