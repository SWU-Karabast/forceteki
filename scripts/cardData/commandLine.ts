// Reading the options of the card data commands (fetch-cards, check-mock-changes).

/** The value given after `option` on the command line, or null if the option is not there. */
export function optionValue(option: string): string | null {
    const index = process.argv.indexOf(option);
    if (index < 0) {
        return null;
    }
    const value = process.argv[index + 1];
    if (value == null || value.startsWith('--')) {
        throw new Error(`${option} needs a value`);
    }
    return value;
}
