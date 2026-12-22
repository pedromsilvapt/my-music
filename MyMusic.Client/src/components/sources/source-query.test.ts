import {describe, expect, it} from "vitest";
import {isValidModifierValue, upsertQueryModifier} from "./source-query.ts";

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
