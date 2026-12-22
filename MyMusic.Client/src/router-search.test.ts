import {describe, expect, it} from "vitest";
import {validatePurchasesSearch} from "./components/sources/source-query.ts";
import {parseSearch, stringifySearch} from "./router-search.ts";

describe("router search", () => {
    it.each([
        "a b", "AC/DC & friends?", "50%", "%20", "c++", "#1", "é", "1999", "1e3", "007", "true", "null", "\"quoted\"",
        "{\"a\":1}", " padded ", "https://music.youtube.com/playlist?list=PL1&feature=share",
    ])("keeps %s as is", text => {
        expect(validatePurchasesSearch(parseSearch(stringifySearch({search: text})))).toEqual({search: text});
    });

    it("url encodes the text", () => {
        expect(stringifySearch({search: "1999"})).toBe("?search=1999");
        expect(stringifySearch({search: "AC/DC & friends 100%"})).toBe("?search=AC%2FDC+%26+friends+100%25");
    });

    it("leaves out missing parameters", () => {
        expect(stringifySearch({search: undefined})).toBe("");
    });
});
