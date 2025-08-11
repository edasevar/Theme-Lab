// Purpose: import from VSIX/JSON/current/blank into ThemeState

import * as vscode from "vscode";
import JSZip from "jszip";
import { parse } from "jsonc-parser";
import { ThemeState, blankTheme } from "./themeState";
import {
	readAppliedCustomizations,
	readCurrentThemeJson,
} from "./currentTheme";

export async function importFromVsix(uri: vscode.Uri): Promise<ThemeState> {
	const buf = Buffer.from(await vscode.workspace.fs.readFile(uri));
	const zip = await JSZip.loadAsync(buf);
	let themeJson: any | undefined;

	// naive but effective: find first file under /themes/*.json
	for (const name of Object.keys(zip.files)) {
		if (/\/themes\/.*\.json$/i.test(name)) {
			try {
				themeJson = JSON.parse(await zip.files[name].async("string"));
				break;
			} catch {
				/* next */
			}
		}
	}
	if (!themeJson) throw new Error("No theme JSON found in VSIX.");
	return fromThemeJson(themeJson);
}

export function fromThemeJson(json: any): ThemeState {
	return {
		name: json.name || "Imported Theme",
		type: /light/i.test(json.type) ? "light" : "dark",
		colors: json.colors || {},
		tokenColors: json.tokenColors || [],
		semanticTokenColors: json.semanticTokenColors || {},
	};
}

export async function importFromJson(uri: vscode.Uri): Promise<ThemeState> {
	const raw = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString(
		"utf8"
	);
	const json = parse(raw);
	return fromThemeJson(json);
}

export async function importFromCurrent(): Promise<ThemeState> {
	const base = (await readCurrentThemeJson()) || {};
	const { workbench, semantic, token } = readAppliedCustomizations();
	const st = fromThemeJson(base);
	st.colors = { ...st.colors, ...workbench };
	const textMateRules =
		token?.textMateRules ||
		token?.light?.textMateRules ||
		token?.dark?.textMateRules ||
		[];
	st.tokenColors = textMateRules;
	st.semanticTokenColors = { ...st.semanticTokenColors, ...semantic };
	return st;
}

export function importBlank(type: "light" | "dark" = "dark") {
	return blankTheme("Theme Lab Theme", type);
}
