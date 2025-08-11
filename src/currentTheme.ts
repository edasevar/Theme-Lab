// Purpose: read current color theme JSON (if available) and applied customizations

import * as vscode from "vscode";
import * as path from "path";
import { promises as fs } from "fs";

export async function readCurrentThemeJson(): Promise<any | undefined> {
	const label = vscode.workspace
		.getConfiguration("workbench")
		.get<string>("colorTheme");
	if (!label) return undefined;

	for (const ext of vscode.extensions.all) {
		const themes: any[] | undefined = ext.packageJSON?.contributes?.themes;
		if (!Array.isArray(themes)) continue;
		for (const t of themes) {
			if (t?.label === label) {
				try {
					const themePath = path.join(ext.extensionPath, t.path);
					const raw = await fs.readFile(themePath, "utf8");
					return JSON.parse(raw);
				} catch {
					/* ignore */
				}
			}
		}
	}
	return undefined;
}

export function readAppliedCustomizations() {
	const wb =
		vscode.workspace
			.getConfiguration("workbench")
			.get<any>("colorCustomizations") || {};
	const sem = vscode.workspace
		.getConfiguration("editor")
		.get<any>("semanticTokenColorCustomizations") || { enabled: true };
	const tmc =
		vscode.workspace
			.getConfiguration("editor")
			.get<any>("tokenColorCustomizations") || {};
	return { workbench: wb, semantic: sem, token: tmc };
}
