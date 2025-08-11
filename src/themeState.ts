// Purpose: theme state model and mapping to VS Code settings

export type FontStyle =
	| ""
	| "bold"
	| "italic"
	| "underline"
	| "strikethrough"
	| string;

export interface ThemeState {
	name: string;
	type: "light" | "dark";
	colors: Record<string, string>;
	semanticTokenColors: Record<
		string,
		{ foreground?: string; fontStyle?: string }
	>;
	tokenColors: Array<{
		name?: string;
		scope: string | string[];
		settings: { foreground?: string; fontStyle?: string };
	}>;
}

export const blankTheme = (
	name = "Theme Lab Theme",
	type: "light" | "dark" = "dark"
): ThemeState => ({
	name,
	type,
	colors: {},
	semanticTokenColors: {},
	tokenColors: [],
});
