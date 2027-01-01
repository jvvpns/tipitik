# Tipitik design guide

*Tipon. Pitik. Handumanan.*

Start with one detail the host recognizes. A window at a grandparent's house, the fields outside a venue or a flower carried at a wedding can shape the whole invitation. Keep the host's event title more prominent than the Tipitik name.

## Studio identity

The Tipitik H1D.2 mark pairs a smiling, tilted T with a mango dot above the middle i. Use the ivory wordmark on dark backgrounds, the deep teal version on light backgrounds and the mango icon in compact spaces. Keep the neutral dark workspace, pearl controls and locally bundled Figtree labels so the event preview stays prominent.

Use the host-only /studio page to edit a draft. Welcome previews the opening scene, Slideshow shows the latest photo beside both QR codes, and Phone previews guest copy. Previews load the same page, scene and styles as the live display. Save before presenting. Design settings are stored in the same files as manual edits.

## Three views, one occasion

1. **Welcome** is the invitation. Each theme has its own composition, not a recolored template. Use a short opening line, two short lines of display type and a single sentence inviting the first photo. Check the longest words before shrinking type.
2. **Playback** belongs to the people in the photograph. The first photo arrives through the theme's signature transition. Later photos dissolve. The surroundings keep moving slowly while the photo and codes stay perfectly still. Keep the entire photo visible, with no decoration over it. Both QR codes stay beside the photo on solid white with their original quiet zones.
3. **Phone** repeats the palette and artwork from the invitation, moving gently. It rests after a minute without a touch and while photos are chosen or sent. A still picture remains for reduced motion, slow phones and browsers without WebGL 2. Keep the consent reminder, camera and library controls, upload progress and retry feedback easy to find. A guest should know who will see the photo before tapping Upload. Once photos are chosen they lead the page: the words shrink, each photo can be removed, more can be added, and Upload is the only filled button. Progress shows on each photo as it is sent.

## Choose a starting point

| ID | Visual direction | First photo | Good fit |
| --- | --- | --- | --- |
| ventanilla | Shadows of a party behind lit capiz panes, set in carved indigo wood | The window slides open | Homecomings, weddings, reunions |
| telon | A printed ticket lying on heavy checked cloth | The cloth is hauled away | Fiestas, birthdays, Christmas |
| tuldok | One field of halftone dots on cobalt | The dots sharpen into the photo | Evening socials, launches, schools |

Earlier theme names open as follows. capiz and wedding use ventanilla, harvest and celebration use telon, midnight uses tuldok.

## Customize one event

Set the theme ID and wording in event.json. Edit the adjacent design.json for the visual details. An example for a garden party follows.

```json
{
  "accent": "#FFE4AB",
  "background": "garden.webp",
  "motion": false,
  "frameShade": 55
}
```

- The optional font field accepts theme, classic, modern or book. The default follows the pack.
- Leave accent empty for the pack color. Button labels and accent text are adjusted automatically so they stay readable against any six-digit hex value.
- Leave background empty to keep the theme. Otherwise place one approved JPG, JPEG, PNG or WebP in assets/. Use a lowercase extension and a simple filename with letters, digits, underscores or dashes. Maximum 8 MiB. Studio does this for you and strips metadata.
- With a background, the optional opening is the photo window as [left, top, width, height] in fractions of the picture, for example [0.16, 0.19, 0.68, 0.6]. Without it the picture fills the screen behind a dark wash. The optional backdrop is the six-digit hex color around the picture.
- The selected file is sent to guests, including embedded metadata. Only use artwork cleared for sharing. Other files in assets/ stay unserved.
- The optional placement is the space for photos as [left, top, width, height] in fractions of the theme's safe area, for example [0.1, 0, 0.6, 1]. Each side is at least 0.4. The safe area never includes the QR codes. Your own frame uses opening instead.
- With an opening, the optional codes places both QR cards on the artwork as two [left, top, width, height] boxes in fractions of the picture, Wi-Fi first. Cards are a quarter taller than wide and at least 0.274 of the height. They cannot overlap the opening or each other. Without codes both sit beside the artwork.
- frameShade is a percentage from 0 to 90. Raise it if the surroundings compete with faces. motion controls every transition and moving scene. Reduced-motion preferences still apply. Playback timing stays in event.json.
- Use the event's theme.css for finishing touches. CSS is visible to guests. It loads after the pack and design values. Keep it local, use trusted styles only and avoid external URLs. Restart and refresh to pick up changes.

## Build a reusable pack

Create themes/your-id/ with the files below. Use a lowercase letter first, followed by lowercase letters, digits or hyphens, up to 40 characters total. The server loads only the selected pack.

| File | Purpose |
| --- | --- |
| theme.css | Layout and type for .display and .phone |
| art.js | Shaders and drawings shared by the monitor and phones, with phoneArt(canvas) returning a function that draws a given second |
| scene.js | Lays out and draws the monitor. Never sent to guests |
| phone.jpg | Still artwork for the upload page, matching phoneArt |
| thumb.jpg | 640×360 picture of the welcome screen for Studio |
| font.woff2, OFL.txt | One display font and its license |

Define --page, --text, --gold (accent), --on (text on the accent) and --serif on :root. Add --lift for accent text on a dark ground or --ink for accent text on paper.

public/gl.js holds the WebGL painter. scene.js calls stage() from public/stage.js with an object.

| Member | Purpose |
| --- | --- |
| ms | Length of the first-photo transition |
| area(W,H) | Space the photo may use. The runtime fits the whole photo inside |
| layout(W,H) | Position page elements. S.t runs from 0 on the welcome screen to 1 in playback |
| frame(seconds) | Draw. Called about 30 times a second while the album is empty, every frame during transitions, then about 20 times a second |
| build(), photo(), reset() | Optional. Copy changed, photo changed, window resized |

Event wording reaches the scene as text already in the page. Never build markup or shader code from it. A scene must still show the wording, codes and photos when WebGL 2 is missing. Review asset rights and update check_public.py and test.py for new public packs. Keep shared layout rules in public/style.css.

## Review

Check 1280×720 and 1920×1080 displays plus 375×740 and 320×568 phones. Inspect an empty album, the first-photo transition, portrait, landscape, batch upload and partial failure. Aim for at least 4.5:1 body text contrast and 44px touch controls. Test actual QR scans at the expected distance. Repeat with reduced motion. Use synthetic imagery for public examples.
