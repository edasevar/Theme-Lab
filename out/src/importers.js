"use strict";
// Purpose: import from VSIX/JSON/current/blank into ThemeState
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.importFromVsix = importFromVsix;
exports.fromThemeJson = fromThemeJson;
exports.importFromJson = importFromJson;
exports.importFromCurrent = importFromCurrent;
exports.importBlank = importBlank;
const vscode = __importStar(require("vscode"));
const jszip_1 = __importDefault(require("jszip"));
const jsonc_parser_1 = require("jsonc-parser");
const themeState_1 = require("./themeState");
const currentTheme_1 = require("./currentTheme");
async function importFromVsix(uri) {
    const buf = Buffer.from(await vscode.workspace.fs.readFile(uri));
    const zip = await jszip_1.default.loadAsync(buf);
    let themeJson;
    // naive but effective: find first file under /themes/*.json
    for (const name of Object.keys(zip.files)) {
        if (/\/themes\/.*\.json$/i.test(name)) {
            try {
                themeJson = JSON.parse(await zip.files[name].async("string"));
                break;
            }
            catch {
                /* next */
            }
        }
    }
    if (!themeJson)
        throw new Error("No theme JSON found in VSIX.");
    return fromThemeJson(themeJson);
}
function fromThemeJson(json) {
    return {
        name: json.name || "Imported Theme",
        type: /light/i.test(json.type) ? "light" : "dark",
        colors: json.colors || {},
        tokenColors: json.tokenColors || [],
        semanticTokenColors: json.semanticTokenColors || {},
    };
}
async function importFromJson(uri) {
    const raw = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString("utf8");
    const json = (0, jsonc_parser_1.parse)(raw);
    return fromThemeJson(json);
}
async function importFromCurrent() {
    const base = (await (0, currentTheme_1.readCurrentThemeJson)()) || {};
    const { workbench, semantic, token } = (0, currentTheme_1.readAppliedCustomizations)();
    const st = fromThemeJson(base);
    st.colors = { ...st.colors, ...workbench };
    const textMateRules = token?.textMateRules ||
        token?.light?.textMateRules ||
        token?.dark?.textMateRules ||
        [];
    st.tokenColors = textMateRules;
    st.semanticTokenColors = { ...st.semanticTokenColors, ...semantic };
    return st;
}
function importBlank(type = "dark") {
    return (0, themeState_1.blankTheme)("Theme Lab Theme", type);
}
//# sourceMappingURL=importers.js.map