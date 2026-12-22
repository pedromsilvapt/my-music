import {describe, expect, it} from "vitest";
import {applyFilterCompletion, getFilterCompletion, isValidModifierValue, upsertQueryModifier, validatePurchasesSearch} from "./source-query.ts";

describe("filter completion", () => {
    /** Completes the query with the name, with `|` marking the caret */
    function complete(marked: string, name: string): string | null {
        const caret = marked.indexOf("|");
        const query = marked.replace("|", "");
        const completion = getFilterCompletion(query, caret);

        if (!completion) {
            return null;
        }

        const result = applyFilterCompletion(query, completion, name);
        return `${result.value.slice(0, result.caret)}|${result.value.slice(result.caret)}`;
    }

    it.each([
        ["|", "artist:|"],
        ["Nemo ar|", "Nemo artist:|"],
        ["Nemo AR|", "Nemo artist:|"],
        ["Nemo ar| OST", "Nemo artist:| OST"],
        ["ar|tis Nemo", "artist:| Nemo"],
        ["ar|:UC1", "artist:|UC1"],
        ["|Nemo", "artist:|Nemo"],
        ["Nemo |", "Nemo artist:|"],
    ])("completes %s to %s", (query, expected) => {
        expect(complete(query, "artist")).toBe(expected);
    });

    it.each(["artist:|", "artist:UC|", "a1|", "Nemo -a|"])("does not complete %s", query => {
        expect(complete(query, "artist")).toBeNull();
    });

    it("returns the prefix before the caret", () => {
        expect(getFilterCompletion("Nemo artist", 7)).toEqual({prefix: "ar", start: 5, end: 11});
    });
});

describe("upsertQueryModifier", () => {
    it("appends the modifier when missing", () => {
        expect(upsertQueryModifier("Nemo", "artist", "UC1")).toBe("Nemo artist:UC1");
        expect(upsertQueryModifier("", "artist", "UC1")).toBe("artist:UC1");
    });

    it("replaces in place and drops duplicates", () => {
        expect(upsertQueryModifier("a artist:A b ARTIST:C", "artist", "B")).toBe("a artist:B b");
    });

    it("keeps other tokens as is", () => {
        expect(upsertQueryModifier("  Re:Zero  foo:bar Nemo ", "album", "X")).toBe("Re:Zero foo:bar Nemo album:X");
    });

    it("throws on values a modifier can't hold", () => {
        expect(() => upsertQueryModifier("Nemo", "artist", "a b")).toThrow();
        expect(() => upsertQueryModifier("Nemo", "artist", "")).toThrow();
    });
});

describe("isValidModifierValue", () => {
    it("rejects empty values and whitespace", () => {
        expect(isValidModifierValue("UC-1_x:y")).toBe(true);
        expect(isValidModifierValue("")).toBe(false);
        expect(isValidModifierValue("a b")).toBe(false);
    });
});

describe("validatePurchasesSearch", () => {
    it("reads the search as text", () => {
        expect(validatePurchasesSearch({search: "Nemo"})).toEqual({search: "Nemo"});
        expect(validatePurchasesSearch({search: 0})).toEqual({search: "0"});
        expect(validatePurchasesSearch({search: false})).toEqual({search: "false"});
    });

    it("ignores empty and unsupported values", () => {
        expect(validatePurchasesSearch({}).search).toBeUndefined();
        expect(validatePurchasesSearch({search: ""}).search).toBeUndefined();
        expect(validatePurchasesSearch({search: ["a", "b"]}).search).toBeUndefined();
    });
});
