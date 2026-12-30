// Misspelled card titles. A title decides the card's internal name (and so which implementation it gets), so these
// are applied before anything else, and are keyed by the internal name the official (misspelled) title gives.

export interface INameCorrection {

    /** Why the official data is wrong. */
    reason: string;

    title: string;
}

export const nameCorrections: Record<string, INameCorrection> = {
    'zeb-orellios#spectre-four': { reason: 'misspelled', title: 'Zeb Orrelios' },
    'c3p0#die-jedi-dogs': { reason: 'spelled with a zero', title: 'C-3PO' },
};
