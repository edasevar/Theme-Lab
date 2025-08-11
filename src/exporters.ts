// Purpose: export ThemeState to JSON, CSS vars, and VSIX

import * as vscode from "vscode";
import JSZip from "jszip";
import { ThemeState } from "./themeState";

const toThemeJson = (s: ThemeState) => ({
	$schema: "vscode://schemas/color-theme",
	name: s.name,
	type: s.type,
	colors: s.colors,
	tokenColors: s.tokenColors,
	semanticTokenColors: s.semanticTokenColors,
});

export async function exportJson(state: ThemeState, dest: vscode.Uri) {
	const json = JSON.stringify(toThemeJson(state), null, 2);
	await vscode.workspace.fs.writeFile(dest, Buffer.from(json, "utf8"));
}

export async function exportCss(state: ThemeState, dest: vscode.Uri) {
	const lines: string[] = [":root {"];
	for (const [k, v] of Object.entries(state.colors)) {
		const varName = k.replace(/[^a-z0-9_.-]/gi, "_");
		lines.push(`  --themelab-${varName}: ${v};`);
	}
	lines.push("}");
	await vscode.workspace.fs.writeFile(
		dest,
		Buffer.from(lines.join("\n"), "utf8")
	);
}

export async function exportVsix(state: ThemeState, dest: vscode.Uri) {
	const zip = new JSZip();
	const pkg = {
		name: state.name.toLowerCase().replace(/\s+/g, "-"),
		displayName: state.name,
		version: "0.0.1",
		publisher: "your-publisher-id",
		engines: { vscode: "^1.90.0" },
		contributes: {
			themes: [
				{
					label: state.name,
					uiTheme: state.type === "light" ? "vs" : "vs-dark",
					path: "./themes/theme.json",
				},
			],
		},
	};
	zip.file("package.json", JSON.stringify(pkg, null, 2));
	zip
		.folder("themes")!
		.file("theme.json", JSON.stringify(toThemeJson(state), null, 2));
	const content = await zip.generateAsync({ type: "nodebuffer" });
	await vscode.workspace.fs.writeFile(dest, content);
}
