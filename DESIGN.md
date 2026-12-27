# Tipitik design guide

*Tipon. Pitik. Handumanan.*

Start with one detail the host recognizes. A window at a grandparent's house, the fields outside a venue or a flower carried at a wedding can shape the whole invitation. Keep the host's event title more prominent than the Tipitik name.

## Studio identity

The eight-pane rosette combines a shell window and a camera aperture, with a golden sun at its center. Studio uses dark teal controls, pale shell surfaces and locally bundled Figtree labels. The artwork belongs to the event. Keep editing tools quieter than the preview.

Use the host-only /studio page to edit a draft. Welcome previews the illustration, Slideshow shows the latest photo and saved QR codes, and Phone previews guest copy. Save before presenting. Use the title selector to switch events. Design settings are stored in the same files as manual edits.

## Three views, one occasion

1. **Welcome** is the invitation. Use a short eyebrow, two short lines of display type and a single sentence inviting the first photo. Keep the central 65% clear. Compose artwork toward the edges. Check the longest words before shrinking type.
2. **Playback** belongs to the people in the photograph. Keep the entire photo visible. Let the theme fill the sides of a portrait or the space above and below a panorama. Shade only the exposed background. Keep both QR codes below the image on solid white with their original quiet zones. No decoration over faces or codes.
3. **Phone** repeats the palette and a small detail from the invitation. Keep the consent reminder, camera and library controls, upload progress and retry feedback easy to find. A guest should know who will see the photo before tapping Upload.

## Choose a starting point

| ID | Visual direction | Good fit |
| --- | --- | --- |
| capiz | Translucent shell-inspired windowpanes framing a sunset over water | Homecomings and gatherings |
| harvest | Gold grain, red fields, hanging ornaments | Christmas reunions |
| midnight | Mint highlights, blue gradients and stars | Evening socials |
| wedding | Botanical corners, sage and champagne | Weddings and anniversaries |
| celebration | Confetti, bright color and bold type | Birthdays and milestones |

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
- Leave accent empty for the pack color. A custom six-digit hex value also colors the upload button. Check the button label and highlighted text for contrast.
- Leave background empty to keep the theme illustration. Otherwise place one approved JPG, JPEG, PNG or WebP in assets/. Use a lowercase extension and a simple filename with letters, digits, underscores or dashes. Maximum 8 MiB. Aim for a 1920×1080 landscape with a quiet center. The same image crops to fit the phone. The server adds a dark wash for text.
- The selected file is sent to guests, including embedded metadata. Only use artwork cleared for sharing. Other files in assets/ stay unserved.
- frameShade is a percentage from 0 to 90. Raise it if portrait margins compete with faces. motion controls decorative animation and slide fades. Reduced-motion preferences still apply. Playback timing stays in event.json.
- Use the event's theme.css for finishing touches. CSS is visible to guests. It loads after the pack and design values. Keep it local, use trusted styles only and avoid external URLs. Restart and refresh to pick up changes.

## Build a reusable pack

Create themes/your-id/theme.css. Use a lowercase letter first, followed by lowercase letters, digits or hyphens, up to 40 characters total. The server loads only the selected pack. Define these shared variables on :root.

| Variable | Purpose |
| --- | --- |
| --page | Outer monitor and phone background |
| --scene | Welcome and playback background |
| --cream | Primary text and camera button |
| --gold | Accent text, frame and upload button |
| --wine | Button text and camera illustration |
| --serif | Headline font stack using local fonts |

Optionally add art.svg and reference it as url(/theme/art.svg) from .sky:after or .phone. Use original static SVG without scripts or external links. Review asset rights and update check_public.py and test.py for new public packs. Keep shared layout rules in public/style.css.

## Review

Check 1280×720 and 1920×1080 displays plus 375×740 and 320×568 phones. Inspect an empty album, portrait, landscape, batch upload and partial failure. Aim for at least 4.5:1 body text contrast and 44px touch controls. Test actual QR scans at the expected distance. Use synthetic imagery for public examples.
