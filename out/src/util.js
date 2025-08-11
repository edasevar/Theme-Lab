"use strict";
// Purpose: helper utilities (color conversion, clone, debounce)
Object.defineProperty(exports, "__esModule", { value: true });
exports.deepClone = exports.rgbaToHex8 = exports.isHex = exports.clamp = void 0;
exports.hex8ToRgba = hex8ToRgba;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
exports.clamp = clamp;
const isHex = (v) => /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);
exports.isHex = isHex;
const hex2 = (n) => n.toString(16).padStart(2, "0");
const rgbaToHex8 = (r, g, b, a) => `#${hex2(r)}${hex2(g)}${hex2(b)}${hex2(a)}`;
exports.rgbaToHex8 = rgbaToHex8;
function hex8ToRgba(hex) {
    const m = /^#?([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(hex);
    if (!m)
        throw new Error("Invalid hex8");
    const h = m[1].length === 6 ? m[1] + "ff" : m[1];
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const a = parseInt(h.slice(6, 8), 16);
    return { r, g, b, a };
}
const deepClone = (x) => JSON.parse(JSON.stringify(x));
exports.deepClone = deepClone;
//# sourceMappingURL=util.js.map