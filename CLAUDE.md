# FocusFlow

React 19 + Vite + Tailwind v4 + Firebase + lucide-react + motion. Dark navy design
system defined in `src/index.css` (`@theme` tokens: background `#0F0F1A`, card
`#1A1A2E`, primary `#7C3AED`, Inter font, radius `0.75rem`).

## Wiki Knowledge Base

A persistent Claude + Obsidian wiki lives at: `/Users/jamsh/claude-obsidian`

When you need context that is not already in this project (prior decisions,
past sessions, cross-project knowledge):

1. Read `wiki/hot.md` first (recent context, ~500 words).
2. If not enough, read `wiki/index.md`.
3. If you need domain specifics, read `wiki/<domain>/_index.md`.
4. Only then read individual wiki pages.

Prefer the `obsidian-vault` MCP tools to search/read (requires Obsidian running with
the Local REST API plugin); fall back to reading the files directly from disk.

Raw full-transcript archives of every session are also auto-saved to
`/Users/jamsh/claude-obsidian/Claude Sessions/` by a Stop hook. To file the current
conversation as a structured wiki note (which feeds the hot.md/index.md context
above), run the vault's `/save` skill.

Do NOT read the wiki for general coding questions or things already in this project.
