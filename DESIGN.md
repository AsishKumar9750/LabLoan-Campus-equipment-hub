# Design System — LabLoan (Workshop Parts-Bin Crib)

> Seed reference: `seed:ba7daf762e1461a5` · Mode: `operate` · Status: Replacement visual world

## Concept

LabLoan looks and operates like a well-kept university engineering stockroom crib (McMaster-Carr × Dieter Rams workshop parts bin): warm machined stone surfaces, crisp 1px hairline divisions instead of floating shadow boxes, sharp 4–6px corners, monospace asset tags as the primary handle, and one high-visibility safety-vermilion accent for primary actions.

## Palette

| Role | Token | Value | Usage |
|---|---|---|---|
| Canvas | `--color-crib-canvas` | `#f2f2ee` | App background (bright lab friendly) |
| Surface | `--color-crib-surface` | `#ffffff` | Cards, panels, tables, modals, inputs |
| Muted surface | `--color-crib-muted` | `#e9e9e2` | Table headers, tag wells, recessed controls |
| Hairline rule | `--color-crib-line` | `#d4d4cb` | Structural 1px borders |
| Subtle rule | `--color-crib-line-subtle` | `#e5e5dd` | Inner row dividers |
| Rail | `--color-crib-rail` | `#18221e` | Persistent left navigation rail, dark admin panel |
| Rail raised | `--color-crib-rail-raised` | `#22302a` | Hover / user block inside rail |
| Rail rule | `--color-crib-rail-line` | `#2d3e37` | Dividers inside rail |
| Primary ink | `--color-crib-ink` | `#161b19` | Headings, body, table values |
| Muted ink | `--color-crib-ink-muted` | `#525956` | Secondary labels, metadata, empty states (≥5.5:1) |
| Action accent | `--color-crib-accent` | `#c2410c` | Primary CTA, active nav indicator, focus ring |
| Action hover | `--color-crib-accent-hover` | `#9a3412` | Hover state for primary CTA |

### Semantic Status Colors
- **Available / Returned / Good:** Forest green (`emerald-700`/`800` on `emerald-50`, border `emerald-200`)
- **Approved / In Repair:** Workshop cobalt (`blue-700` on `blue-50`, border `blue-200`)
- **Pending Approval:** Steel blue (`sky-800` on `sky-50`, border `sky-200`)
- **Checked Out / Minor Wear:** Industrial amber (`amber-800` on `amber-50`, border `amber-300`)
- **Overdue / Damaged / Open / Severe:** Signal crimson (`red-800` on `red-50`, border `red-200`)

## Typography & Geometry
- **UI Sans:** System geometric/humanist stack (`Inter`, `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, sans-serif)
- **Data Mono:** `ui-monospace`, `SFMono-Regular`, `Menlo`, `Consolas`, monospace — **only** for asset tags (`ECE-RPI-001`), room codes (`B-204`), student IDs (`STU-2026-041`), and tabular timestamps.
- **Corner Radius:** `rounded` (`4px`) for controls, buttons, inputs, tags, badges; `rounded-md` (`6px`) for panels, tables, modals. Avoid `rounded-2xl` floating bubbles.
- **Depth:** Flat hairline borders (`1px solid #d4d4cb`) for layout hierarchy. Shadows reserved for modals only.
- **Motion:** Crisp 150ms state transitions only; zero ambient pulsing or decorative entrance choreography.
