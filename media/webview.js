// Purpose: webview UI logic — tabs, template, alpha color, navigation, messaging

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const post = (type, payload = {}) => vscode.postMessage({ type, ...payload });
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const isHex = (v) => /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);

let TEMPLATE = null;
let STATE = null;

function hex8ToRGBA(hex) {
	const h = hex.replace("#", "");
	const hh = h.length === 6 ? h + "ff" : h;
	return {
		r: parseInt(hh.slice(0, 2), 16),
		g: parseInt(hh.slice(2, 4), 16),
		b: parseInt(hh.slice(4, 6), 16),
		a: parseInt(hh.slice(6, 8), 16),
	};
}
function toHex2(n) {
	return n.toString(16).padStart(2, "0");
}
function rgbHex6({ r, g, b }) {
	return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
}

function toCssVarKey(key) {
	// Generic: dot → dash; keep a few friendlier aliases for readability
	const dashed = key.replace(/\./g, "-");
	return dashed
		.replace("titleBar.activeBackground", "titleBar-activeBackground")
		.replace("sideBar.background", "sideBar-background")
		.replace("statusBar.background", "statusBar-background")
		.replace("editor.background", "editor-background")
		.replace("editor.foreground", "editor-foreground")
		.replace("editorCursor.foreground", "editorCursor-foreground")
		.replace("editor.lineHighlightBackground", "editor-lineHighlightBackground")
		.replace("editor.selectionBackground", "editor-selectionBackground")
		.replace("breadcrumb.foreground", "breadcrumb-foreground")
		.replace("panel.background", "panel-background")
		.replace("terminal.background", "terminal-background")
		.replace("terminal.foreground", "terminal-foreground")
		.replace("notifications.background", "notifications-background")
		.replace("notifications.foreground", "notifications-foreground");
}

const DEFAULT_TEMPLATE = {
	colors: {
		Editor: {
			"editor.background": { description: "Main editor background." },
			"editor.foreground": { description: "Default text color." },
			"editor.lineHighlightBackground": {
				description: "Line highlight background.",
			},
			"editorCursor.foreground": { description: "Cursor color." },
		},
		Workbench: {
			"activityBar.background": { description: "Activity Bar background." },
			"statusBar.background": { description: "Status Bar background." },
			"sideBar.background": { description: "Side Bar background." },
			"titleBar.activeBackground": {
				description: "Title Bar background (active).",
			},
		},
	},
	semanticTokenColors: { types: {}, modifiers: {} },
	tokenColors: { General: [] },
};

// ---- Boot ----
async function loadTemplate() {
	try {
		const el = document.getElementById("themelab-template");
		const raw = el ? el.textContent || "{}" : "{}";
		const parsed = JSON.parse(raw);
		TEMPLATE = parsed && parsed.colors ? parsed : DEFAULT_TEMPLATE;
	} catch {
		TEMPLATE = DEFAULT_TEMPLATE;
	}
}

function initTabs() {
	$$(".tab").forEach((btn) => {
		btn.addEventListener("click", () => {
			$$(".tab").forEach((b) => b.classList.toggle("active", b === btn));
			$$(".pane").forEach((p) => p.classList.remove("active"));
			$("#pane-" + btn.dataset.tab).classList.add("active");
		});
	});
}

function fillColorSelectors() {
	const catSel = $("#color-category");
	const list = $("#color-key-list");
	catSel.innerHTML = "";
	Object.keys(TEMPLATE.colors || {}).forEach((cat) => {
		const opt = document.createElement("option");
		opt.value = cat;
		opt.textContent = cat;
		catSel.appendChild(opt);
	});
	catSel.addEventListener("change", () => {
		const cat = catSel.value;
		list.innerHTML = "";
		const keys = Object.keys((TEMPLATE.colors || {})[cat] || {});
		keys.forEach((k) => {
			const li = document.createElement("li");
			li.dataset.key = k;
			const sw = document.createElement("div");
			sw.className = "swatch";
			const val = STATE?.colors?.[k] || "#00000000";
			sw.style.background = val;
			const label = document.createElement("div");
			label.textContent = k;
			li.appendChild(sw);
			li.appendChild(label);
			li.addEventListener("click", () => selectColorKey(k, li));
			list.appendChild(li);
		});
		// auto-select first
		if (keys.length) selectColorKey(keys[0], list.firstChild);
	});
	catSel.dispatchEvent(new Event("change"));
}

function selectColorKey(key, liEl) {
	$$("#color-key-list li").forEach((li) => li.classList.remove("active"));
	liEl?.classList.add("active");
	const cat = $("#color-category").value;
	const desc = TEMPLATE.colors?.[cat]?.[key]?.description || "";
	$("#color-desc").textContent = desc;
	setColorInputs(STATE?.colors?.[key] || "#000000ff");
	$("#apply-color").dataset.key = key;
	$("#nav-color").dataset.key = key;
	navHighlight(key);
}

function setColorInputs(hex) {
	const { r, g, b, a } = hex8ToRGBA(hex);
	$("#color-picker").value = rgbHex6({ r, g, b });
	$("#alpha").value = a;
	$("#alpha-num").value = a;
	$("#color-hex").value = hex.startsWith("#") ? hex : "#" + hex;
}
function getColorInputs() {
	const hex6 = $("#color-picker").value;
	const a = clamp(parseInt($("#alpha").value, 10) || 0, 0, 255);
	return hex6 + a.toString(16).padStart(2, "0");
}
function initColorTools() {
	$("#color-picker").addEventListener("input", () => {
		const a = clamp(parseInt($("#alpha").value, 10) || 255, 0, 255);
		$("#color-hex").value =
			$("#color-picker").value + a.toString(16).padStart(2, "0");
	});
	$("#alpha").addEventListener("input", () => {
		$("#alpha-num").value = $("#alpha").value;
		const hex6 = $("#color-picker").value;
		$("#color-hex").value =
			hex6 + parseInt($("#alpha").value, 10).toString(16).padStart(2, "0");
	});
	$("#alpha-num").addEventListener("input", () => {
		const v = clamp(parseInt($("#alpha-num").value, 10) || 0, 0, 255);
		$("#alpha").value = v;
		$("#alpha").dispatchEvent(new Event("input"));
	});
	$("#color-hex").addEventListener("input", () => {
		const v = $("#color-hex").value.trim();
		if (isHex(v)) {
			const { r, g, b, a } = hex8ToRGBA(v);
			$("#color-picker").value = rgbHex6({ r, g, b });
			$("#alpha").value = a;
			$("#alpha-num").value = a;
		}
	});
	$("#apply-color").addEventListener("click", () => {
		const key = $("#apply-color").dataset.key;
		const hex = $("#color-hex").value.trim();
		if (!isHex(hex)) {
			alert("Invalid color hex");
			return;
		}
		STATE.colors[key] = hex.length === 7 ? hex + "ff" : hex;
		syncState();
		applyPreviewColor(key, STATE.colors[key]);
		// update switch
		const li = $(`#color-key-list li[data-key="${key}"] .swatch`);
		if (li) li.style.background = STATE.colors[key];
	});
	$("#nav-color").addEventListener("click", (e) =>
		navHighlight(e.currentTarget.dataset.key)
	);
}

function fillTokenSelectors() {
	const list = $("#token-list");
	const base = TEMPLATE.tokenColors?.General || [];
	// merge base (template) with current state by name
	const byName = Object.create(null);
	base.forEach((r) => (byName[r.name || ""] = r));
	(STATE.tokenColors || []).forEach(
		(r) => (byName[r.name || ""] = { ...byName[r.name || ""], ...r })
	);

	const merged = Object.values(byName);
	list.innerHTML = "";
	merged.forEach((r, i) => {
		const li = document.createElement("li");
		li.dataset.index = String(i);
		const sw = document.createElement("div");
		sw.className = "swatch";
		sw.style.background = r.settings?.foreground || "transparent";
		const label = document.createElement("div");
		label.textContent = r.name || `Rule ${i + 1}`;
		li.appendChild(sw);
		li.appendChild(label);
		list.appendChild(li);
	});
	if (merged.length) selectTokenRule(merged, 0, list.firstChild);

	$("#apply-token").addEventListener("click", () => {
		const idx = parseInt($("#apply-token").dataset.index, 10);
		const ref = merged[idx];
		const scopeRaw = $("#token-scope").value.trim();
		const scopes = scopeRaw.includes(",")
			? scopeRaw.split(",").map((s) => s.trim())
			: scopeRaw;
		const fs = readFontStyle("#pane-tokens");
		const fg = $("#token-hex").value.trim() || undefined;
		const rule = {
			name: ref.name,
			scope: scopes,
			settings: { fontStyle: fs, foreground: fg },
		};
		const i = (STATE.tokenColors || []).findIndex(
			(r) => (r.name || "") === (ref.name || "")
		);
		if (i >= 0) STATE.tokenColors[i] = rule;
		else STATE.tokenColors.push(rule);
		syncState();
		applyPreviewTokens();
		const li = $(`#token-list li[data-index="${idx}"] .swatch`);
		if (li) li.style.background = fg || "transparent";
	});
	$("#nav-token").addEventListener("click", () =>
		navHighlight("editor.foreground")
	);
	$("#add-token").addEventListener("click", () => {
		const name = prompt("Name this token rule:");
		if (!name) return;
		STATE.tokenColors.push({ name, scope: "", settings: {} });
		syncState();
		alert("New token rule added. Edit scopes/style, then Apply.");
	});
}

function selectTokenRule(list, idx, liEl) {
	$$("#token-list li").forEach((li) => li.classList.remove("active"));
	liEl?.classList.add("active");
	const r = list[idx];
	$("#token-scope").value = Array.isArray(r.scope)
		? r.scope.join(", ")
		: r.scope || "";
	$("#token-hex").value = r.settings?.foreground || "";
	setFontStyle("#pane-tokens", r.settings?.fontStyle || "");
	$("#token-desc").textContent = r.description || "";
	$("#apply-token").dataset.index = String(idx);
	navHighlight("editor.foreground");
}

function fillSemanticSelectors() {
	const list = $("#sem-list");
	const parts = TEMPLATE.semanticTokenColors || { types: {}, modifiers: {} };
	const flat = [];
	Object.entries(parts.types || {}).forEach(([k, v]) =>
		flat.push([k, v.description || ""])
	);
	Object.entries(parts.modifiers || {}).forEach(([k, v]) =>
		flat.push([k, v.description || ""])
	);
	list.innerHTML = "";
	flat.forEach(([k, desc], i) => {
		const li = document.createElement("li");
		li.dataset.key = k;
		const sw = document.createElement("div");
		sw.className = "swatch";
		sw.style.background =
			STATE.semanticTokenColors?.[k]?.foreground || "transparent";
		const label = document.createElement("div");
		label.textContent = k;
		li.appendChild(sw);
		li.appendChild(label);
		li.addEventListener("click", () => selectSemanticToken(k, desc, li));
		list.appendChild(li);
	});
	if (flat.length) selectSemanticToken(flat[0][0], flat[0][1], list.firstChild);

	$("#apply-sem").addEventListener("click", () => {
		const tok = $("#apply-sem").dataset.key;
		const fs = readFontStyle("#pane-semantics");
		const fg = $("#sem-hex").value.trim() || undefined;
		STATE.semanticTokenColors[tok] = { fontStyle: fs, foreground: fg };
		syncState();
		applyPreviewTokens();
		const li = $(`#sem-list li[data-key="${tok}"] .swatch`);
		if (li) li.style.background = fg || "transparent";
	});
	$("#nav-sem").addEventListener("click", () =>
		navHighlight("editor.foreground")
	);
}

function selectSemanticToken(tok, desc, liEl) {
	$$("#sem-list li").forEach((li) => li.classList.remove("active"));
	liEl?.classList.add("active");
	const def = STATE.semanticTokenColors[tok] || {};
	$("#sem-hex").value = def.foreground || "";
	setFontStyle("#pane-semantics", def.fontStyle || "");
	$("#sem-desc").textContent = desc || "";
	$("#apply-sem").dataset.key = tok;
	navHighlight("editor.foreground");
}

function setFontStyle(rootSel, fontStyle) {
	const set = new Set((fontStyle || "").split(/\s+/).filter(Boolean));
	$$(rootSel + " .fontstyle input[type=checkbox]").forEach(
		(cb) => (cb.checked = set.has(cb.value))
	);
}
function readFontStyle(rootSel) {
	const vals = $$(rootSel + " .fontstyle input[type=checkbox]")
		.filter((cb) => cb.checked)
		.map((cb) => cb.value);
	return vals.join(" ");
}

// ---- Preview ----
function applyPreviewColor(key, hex) {
	const varKey = toCssVarKey(key);
	document.documentElement.style.setProperty(`--${varKey}`, hex);
}
function applyPreviewTokens() {
	const rules = STATE.tokenColors || [];
	const pick = (byName, needles) => {
		let r = rules.find(
			(x) => (x.name || "").toLowerCase() === byName.toLowerCase()
		);
		if (r) return r;
		return rules.find((x) => {
			const scopes = Array.isArray(x.scope)
				? x.scope
				: x.scope
				? [x.scope]
				: [];
			return scopes.some((s) =>
				needles.some((n) => (s || "").toLowerCase().includes(n))
			);
		});
	};
	const apply = (varName, rule) => {
		const c = rule?.settings?.foreground;
		if (c) document.documentElement.style.setProperty(`--${varName}`, c);
	};
	apply("tm-keyword", pick("Keyword", ["keyword", "storage"]));
	apply("tm-string", pick("String", ["string"]));
	apply("tm-variable", pick("Variable", ["variable", "parameter"]));
	apply("tm-type", pick("Type", ["entity.name.type", "support.type"]));
	apply("tm-number", pick("Number", ["constant.numeric"]));
	apply("tm-operator", pick("Operator", ["operator"]));
}

function navHighlight(key) {
	const target = document.querySelector(`[data-preview-target="${key}"]`);
	if (!target) return;
	target.classList.add("highlight");
	target.scrollIntoView({ behavior: "smooth", block: "center" });
	setTimeout(() => target.classList.remove("highlight"), 1000);
}

// ---- Messaging ----
function syncState() {
	post("set-state", { state: STATE });
}
function initHeaderButtons() {
	$$(".start button, .export button").forEach((b) => {
		if (b.dataset.start)
			b.addEventListener("click", () =>
				post("choose-start", { mode: b.dataset.start })
			);
		if (b.dataset.export)
			b.addEventListener("click", () =>
				post("export", { format: b.dataset.export })
			);
	});
}

// ---- Init ----
async function main() {
	initTabs();
	initHeaderButtons();
	await loadTemplate();
	fillColorSelectors();
	initColorTools();
	fillTokenSelectors();
	fillSemanticSelectors();
	post("init-request");
}

window.addEventListener("message", (event) => {
	const msg = event.data;
	if (msg.type === "init-data") {
		STATE = msg.state || {
			name: "Theme Lab Theme",
			type: "dark",
			colors: {},
			tokenColors: [],
			semanticTokenColors: {},
		};
		Object.entries(STATE.colors || {}).forEach(([k, v]) =>
			applyPreviewColor(k, v)
		);
		$("#color-category").dispatchEvent(new Event("change"));
	}
});

main();
