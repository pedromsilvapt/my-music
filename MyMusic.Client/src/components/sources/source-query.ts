const MODIFIER_REGEX = /^([A-Za-z]+):\S+$/;

/** Whether the value can be written as a `key:value` modifier, which can't be empty or have whitespace */
export function isValidModifierValue(value: string): boolean {
    return /^\S+$/.test(value);
}

/**
 * Sets the `key:value` modifier in a source's search query: the first token with that key (case-insensitive) is
 * replaced in place and any others are removed, or it is appended when missing. Every other token is kept as is.
 * Mirrors the server's `QueryParser.Upsert`.
 */
export function upsertQueryModifier(query: string, key: string, value: string): string {
    if (!isValidModifierValue(value)) {
        throw new Error(`Invalid query value "${value}"`);
    }

    const modifier = `${key}:${value}`;
    const tokens: string[] = [];
    let found = false;

    for (const token of query.split(/\s+/).filter(Boolean)) {
        if (MODIFIER_REGEX.exec(token)?.[1].toLowerCase() !== key.toLowerCase()) {
            tokens.push(token);
        } else if (!found) {
            found = true;
            tokens.push(modifier);
        }
    }

    if (!found) {
        tokens.push(modifier);
    }

    return tokens.join(' ');
}
