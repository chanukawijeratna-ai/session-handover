# Design notes

These cover the README images in `docs/images/`. `docs/images/build.js` draws all of them, so change the palette and shared pieces there.

## Palette

The owner asked for a teal and navy feel, with rich backgrounds and real shapes rather than bare wireframes.

| Role | Colour | Used for |
|---|---|---|
| Navy background | `#0B1E2D` | Image panels |
| Navy surface | `#173650`, bars `#1D4060`, lines `#244A6B` | Windows, boxes, contour lines, lifelines |
| Teal | `#3FB4A6`, light `#7FD1C7`, dim `#2B7F78` | Sessions, tags, "delivered" |
| Amber highlight | `#F4B860` | The handover itself, the key, anything that needs the user: "held", "Ask you" |
| Text | `#EAF2F5`, muted `#9DB4C3` | Copy |

## Surfaces

- Every image sits on its own rounded navy panel. This keeps it readable on both light and dark GitHub themes.
- Texture comes from fractal-noise grain, topographic contour lines and two blurred glows per image.
- Boxes have a corner radius of 5 to 14 and a soft two-layer drop shadow, with no pill shapes.

## Type

- System sans stack for copy.
- A monospace stack only for commands and terminal mock-ups, where the product needs it.
- Hierarchy comes from size and weight: titles 30, headings 17 to 21, notes 14 to 15.

## Motion

- The owner approved motion.
- **Hero and flow:** a handover document chip travels along the amber arrow on `cubic-bezier(.45,0,.55,1)`.
- **Hero only:** the waiting session's status dot pulses with ease-in-out.
- **Reduced motion:** `prefers-reduced-motion` stops all motion and parks the chip mid-arrow.

## Checking

Render each SVG with headless Edge (`msedge --headless=new --screenshot ... --window-size=1200,<height>`). Check two frames: one with `--force-prefers-reduced-motion` for the still frame, and one with `--virtual-time-budget=1800` for a mid-animation frame.
