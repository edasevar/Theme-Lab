"use strict";
// Purpose: theme state model and mapping to VS Code settings
Object.defineProperty(exports, "__esModule", { value: true });
exports.blankTheme = void 0;
const blankTheme = (name = "Theme Lab Theme", type = "dark") => ({
    name,
    type,
    colors: {},
    semanticTokenColors: {},
    tokenColors: [],
});
exports.blankTheme = blankTheme;
//# sourceMappingURL=themeState.js.map