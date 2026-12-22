/**
 * The tool's console output. By default it prints stage headings, summaries, warnings and errors;
 * `--verbose` adds a line per file, as the Python script's does.
 */
export class CardImagesLog {
    private readonly verbose: boolean;
    private readonly writeLine: (line: string) => void;

    /**
     * @param verbose Print {@link detail} lines too.
     * @param writeLine Where lines go; specs pass a collector.
     */
    public constructor(verbose: boolean, writeLine: (line: string) => void = (line) => process.stdout.write(line + '\n')) {
        this.verbose = verbose;
        this.writeLine = writeLine;
    }

    /** A heading for a stage or a set. */
    public heading(text: string): void {
        this.writeLine('');
        this.writeLine(`── ${text} ──`);
    }

    public info(text: string): void {
        this.writeLine(`  · ${text}`);
    }

    /** A line printed as given, indented, such as a row of a summary table. */
    public line(text: string): void {
        this.writeLine(`  ${text}`);
    }

    /** A per-file line, printed only with `--verbose`. */
    public detail(text: string): void {
        if (this.verbose) {
            this.writeLine(`    ${text}`);
        }
    }

    public warn(text: string): void {
        this.writeLine(`! ${text}`);
    }

    public error(text: string): void {
        this.writeLine(`✗ ${text}`);
    }
}
