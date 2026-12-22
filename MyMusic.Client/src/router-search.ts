import {parseSearchWith, stringifySearchWith} from "@tanstack/react-router";

/**
 * How query string parameters are read and written. The router's defaults treat text as JSON, so that searching for
 * `1999` would be written as `"1999"`, and opening `1e3` would search for `1000`. Text is kept as is instead.
 */
export const parseSearch = parseSearchWith(value => value);
export const stringifySearch = stringifySearchWith(JSON.stringify);
