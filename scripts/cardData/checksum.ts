// The checksum line of a file in card-data/official. `fetch-cards` writes each file with the checksum of what follows
// that line, and `generate-cards` fails for a file whose content no longer matches it: a file edited by hand. It
// guards against mistakes, not against someone set on getting round it.

import crypto from 'crypto';
import { normalizeLineEndings } from '../cardDataHash';

const checksumLinePattern = /^\/\/ checksum: ([0-9a-f]{16})$/;

/** The checksum of a file's body. Line endings do not count, so a checkout with CRLF endings still matches. */
export function computeChecksum(body: string): string {
    return crypto.createHash('sha256')
        .update(normalizeLineEndings(body))
        .digest('hex')
        .slice(0, 16);
}

/** The file: its header line, the checksum line, then the body. */
export function withChecksum(header: string, body: string): string {
    return `${header}\n// checksum: ${computeChecksum(body)}\n${body}`;
}

export enum ChecksumStatus {
    Valid = 'valid',

    /** The second line is not a checksum line. */
    Missing = 'missing',

    /** The body has changed since the checksum was written. */
    Mismatch = 'mismatch',
}

export function checkChecksum(text: string): ChecksumStatus {
    const lines = normalizeLineEndings(text).split('\n');
    const match = checksumLinePattern.exec(lines[1] ?? '');
    if (match == null) {
        return ChecksumStatus.Missing;
    }

    const body = lines.slice(2).join('\n');
    return computeChecksum(body) === match[1] ? ChecksumStatus.Valid : ChecksumStatus.Mismatch;
}
