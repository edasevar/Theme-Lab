# Changelog

All notable changes to this project will be documented in this file.

## Unreleased

## 1.1.0
### Added
- **Colors pane**: category → **list of keys with swatches**; alpha `#RRGGBBAA` editing (picker, slider, text).
- **Tokens pane**: **merged list** of TextMate rules (template + current/custom); edit `scope`, `foreground`, `fontStyle`; create new rules.
- **Semantic pane**: **types + modifiers list** with descriptions; edit/apply `foreground` and `fontStyle`.
- **Preview**: expanded surfaces (title bar, breadcrumbs, sidebar, editor tabs, gutter, **active line**, **selection**, cursor, Problems panel, terminal, notifications, status bar).
- **Navigation highlight**: “Locate in Preview” scrolls to and highlights the target element.
- **Template loading**: embedded JSON/JSONC (no fetch) for CSP-safe, offline webview startup.
### Changed
- Docs: README expanded with current features, commands, settings, quick start, roadmap.
- Docs: Project memory file populated with architecture and decisions.
### Fixed
- CSP/fetch failures that previously blocked styles or template data.
  
## 1.0.0 - Initial release

- Initial public release of Theme Lab
