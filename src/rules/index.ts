import { brokenLink } from "./broken-link/rule.js";
import { missingImage } from "./missing-image/rule.js";
import { missingScript } from "./missing-script/rule.js";

export const rules = [missingScript, brokenLink, missingImage];
