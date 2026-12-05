# Louvre palace portfolio — design

Approved in chat 2026-12-04. Branch `palace`; the original silver site is tagged `original-silver`.

## Intent
Joseph wants the home page to be a palace-museum of all his work. You don't scroll a
page. You stand in a room of the Louvre and click: floor arrows take you to the next room
(like Street View), and every framed piece on the walls is one of his projects. It should
feel like history and look impressive, and recruiters should still find everything fast.

## Goals
- Real Louvre room photos (freely licensed, credited), with his work hung on the walls.
- Click to move between rooms with a smooth zoom transition; click any piece to zoom into it and read its museum label.
- Every piece of work on the current site is in it: the 4 projects, all Fall 2026 class work, ReHarvest, EA SWOT, experience, résumé and contact.

## Non-goals / anti-goals
- Not a real 3D engine, and no WASD walking (his call).
- A recruiter must never be stuck. A "Catalogue" button lists everything as plain links, and the résumé is one click away.
- No Louvre logo or official branding. It's "The Solomon Collection", photographed in the Louvre.
- The keep-off items stay off: @billfromunicef, OVO, Virgil/Off-White, and Lattice as headline.

## Approaches considered
1. **Photo rooms + click hotspots (picked).** Real photos as room views; exhibits are mapped onto wall quads with CSS `matrix3d`; zoom/crossfade between rooms. Looks real and stays light.
2. Three.js 3D rooms. He said no 3D.
3. Illustrated or CSS rooms. Less "history" than the real palace, and more work for a worse look.

## Rooms (my call on the exact mapping; he approved the outline)
| Room (photo) | Work |
|---|---|
| Cour Carrée (entrance, dusk) | Name, degrees, résumé plaque, contact plaque |
| Grande Galerie | JARVIS, SignSpeak, ClearRead, Entering the Forest 2 |
| Galerie d'Apollon | IDSN 599: ReHarvest, Netflix pricing, AI Concept Validation Copilot |
| Napoleon III Apartments | PRIN 520 Drift, IDSN 581 Brunello Cucinelli |
| Salle des Caryatides | IDSN 540: Theranos, AI and personalization, How people get ideas |
| Cour Marly | EA SWOT (MOR 443), IDSN 579: shorts, Yanimal, sophishy |
| Daru staircase (Winged Victory) | Experience: Mariner, Marshall Behavioral Lab, BlackGen, LavaLab |

## Behavior
- The room photo covers the viewport in image coordinates, so hotspots stay put at any size. On narrow screens you drag to pan; on desktop there's a slight parallax that follows the pointer.
- Exhibits: the frame image (screenshot, or a typographic poster when there's no image) is mapped onto a wall quad. Hover shows a soft gold outline. Click zooms the camera to it and opens the label (title, course/context, what it is, my part, links to the existing /projects/[slug] and /reharvest pages, live, source, PDF).
- Arrows: floor chevrons labeled with the next room. Click zooms toward them, then crossfades in. Keyboard: arrow keys and Esc.
- Corner floor plan map: jump to any room. The URL hash holds the room, so a link can be shared.
- Credits: a "Photo credits" link lists author, license, and source for every photo.

## Look
Gold and ivory instead of silver, with a serif display face (Cormorant Garamond) and museum label cards.
The existing case-study pages keep their current style for v1.

## Left to the builder
Exact quad coordinates per photo, poster designs, transition timings, image compression.
