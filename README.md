<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/studio/tipitik-reverse.svg">
  <img src="public/studio/tipitik.svg" width="240" alt="Tipitik">
</picture>

# Tipitik Studio

**Tipon. Pitik. Handumanan.**

Put everyone's photos on the big screen while the party is still going. Guests scan a code, pick their photos and see them appear seconds later. No app to install, no accounts and no cloud. Tipitik runs on your Mac over the event Wi-Fi, and the photos stay there.

![Tipitik Studio with the Ventanilla theme, its editor and a temporary example event](docs/studio.jpg)

## What you get

- **Three living themes.** The artwork moves gently on the welcome screen, around the slideshow and on guests' phones.
- **Your own frame.** Upload a design from Canva or any editor. Choose where photos and QR codes go.
- **A simple page for guests.** They can take or choose several photos, remove any, and watch each one send.
- **Whole photos, always.** Nothing is cropped on the big screen or covered by a design.
- **A studio for the host.** Preview the welcome screen, slideshow and phone page before you present.
- **Photos stay local.** Studio and the album open only on the host Mac, and it works without internet. See [Privacy](#privacy).

## Themes

### Ventanilla

A party glimpsed through a capiz window at night. The window slides open for the first photo.

<p><img src="docs/ventanilla.jpg" height="300" alt="Ventanilla welcome screen, silhouettes behind lit capiz panes"> <img src="docs/ventanilla-phone.jpg" height="300" alt="Ventanilla upload page with four sample photos chosen"></p>

### Telon

A ticket resting on rippling checked cloth.

<p><img src="docs/telon.jpg" height="300" alt="Telon welcome screen, a cream ticket on red checked cloth"> <img src="docs/telon-phone.jpg" height="300" alt="Telon upload page with four sample photos chosen"></p>

### Tuldok

Living dots in bold blue, white and pink.

<p><img src="docs/tuldok.jpg" height="300" alt="Tuldok welcome screen, a halftone shell on bright blue"> <img src="docs/tuldok-phone.jpg" height="300" alt="Tuldok upload page with four sample photos chosen"></p>

Change the typeface, accent color, wording and photo position of any theme. Motion can be turned off, and it respects the reduced motion setting on each device.

## Requirements

- A Mac with Python 3.9 or later
- Apple command line tools, including clang
- Node with npm on PATH. The QR helper uses npm's bundled qrcode-terminal/vendor/QRCode
- Phones with a recent browser, on the same Wi-Fi as the Mac

The launcher does not install anything. Run `./start.command test` first to check compatibility.

## Try it

Open Terminal in this folder and run

```sh
./start.command --preview ventanilla --port 8181
```

Then open [Studio on this Mac](http://127.0.0.1:8181/studio). Switch themes, create an event and use the upload link in the Wi-Fi tab to try a photo. The preview works only on this Mac. Control–C discards its events and photos. Existing albums stay untouched.

## Host an event

1. **Start.** Connect the Mac to the event Wi-Fi. Double-click **start.command** or run `./start.command`, and keep Terminal open. If port 8080 is busy, run `./start.command --port 8081` and follow the printed link.
2. **Create the event.** Open [Tipitik Studio](http://127.0.0.1:8080/studio) and select **New event**. Existing events are in the title menu.
3. **Design it.** Choose a theme or [your own frame](#use-your-own-frame). Set the wording and slide duration in **Details**.
4. **Add Wi-Fi.** Enter the network name and password, or pick one under **Use saved Wi-Fi**. Anyone who photographs the Wi-Fi code can recover the password.
5. **Check and save.** Review **Welcome**, **Slideshow** and **Phone**, then **Save changes**. Guests with the page already open need to refresh it.
6. **Present.** Move the browser to the monitor and choose **Present**. Press Escape to return.

Keep the Mac plugged in. For the fastest uploads, place it near the router or connect it by cable.

**Two screens.** Keep Studio on the laptop and open [the live album](http://127.0.0.1:8080/) in a second window on the monitor. Use Control–Command–F for browser fullscreen.

**During the event.** **Event activity** shows total photos, uploads in progress, free storage and the latest photos. Let uploads finish before switching events. Guests should scan again after a switch or restart.

**Photo position.** In **Design**, choose **Adjust** and drag the outline on the Slideshow preview, or use arrow keys and Shift with arrow keys. **Reset** restores the theme's layout.

**Passwords.** Tipitik never reads credentials from the system or shows a saved password. Leave the field blank to keep the current one. Reusing a network copies its password between event folders on this Mac.

## Use your own frame

Make a landscape picture, ideally 1920×1080, with an empty area for photos. Export a PNG with a transparent window, or leave the window plain white. PNG, JPG and WebP work, up to 8 MiB. Leave QR codes out of it, because Tipitik adds them.

1. In **Design**, choose **Your own frame** or drop the file onto the preview.
2. Studio finds the empty window and picks a matching surround color. Drag the outline or its corner to adjust it.
3. If the picture has no window, choose **Background**. It is dimmed and photos sit on top.
4. Save.

**QR codes** sit beside the artwork. To place them on it, leave clear space for two codes and choose **On artwork**. Drag each code or its corner on the preview. Codes keep a white card, stay above a minimum size and cannot overlap the photos, each other or the edge. This needs artwork with a photo window, close to 16:9. **Beside artwork** puts them back. Test-scan from where guests will stand.

Uploaded artwork does not move. Studio accepts pictures only, not HTML or CSS, because guests' phones open whatever is uploaded.

## Rehearse

- The test uses isolated temporary events, fake credentials and port 18176 on loopback. It exercises 25 tiny concurrent PNG uploads, conversion, invalid input, restart persistence, separate albums, stale pages and theme rendering. It does not measure real phone throughput.
- For practice create a separate rehearsal event. Scan both codes on real phones, take a photo and choose several portrait and landscape photos. Check the live count, uncropped display, pause, resume, loop and restart. New photos take priority at the next transition. At six seconds each, 25 photos take 2½ minutes.
- For local preview only run `./start.command --ip 127.0.0.1`. For the venue the launcher tries en0 then en1. If the printed address is wrong, specify the Mac's actual local IPv4 address with `./start.command --ip 192.168.1.23`. Add `--port 8081` for a busy port. Guest isolation and firewalls can prevent phones reaching the Mac.
- Use JPEG, PNG or HEIC, up to 30 MiB and 100 megapixels per file. Three conversions run at a time. Keep the upload page open until confirmation. Make sure the Mac has space for originals and previews.

## Privacy

Use a trusted LAN. Anyone who can reach the upload page can contribute without moderation. HTTP is unencrypted. The display, QR codes and album are loopback-only. The session identifier prevents accidental cross-event uploads and is visible to guests. The app has no removal control.

Keep guest photos, network settings and local event folders out of issues, pull requests and screenshots. Use a disposable preview with fictional details for public examples. The included test uses dummy network values.

## Local files

Each event gets its own folder under `events/`. Back up that folder privately. Originals in photos/ may include location metadata. The slides/ folder stores oriented JPEG copies for display. The Wi-Fi settings are local plaintext. Clear them in Studio and save after the event.

For terminal setup, `./start.command new summer-social` creates and selects a new event. Use `./start.command use summer-social` to switch back before launch. Restart after hand-editing files. Events saved with an earlier theme open in the closest new one. A theme.css written for an earlier theme may need adjusting. [DESIGN.md](DESIGN.md) covers the three included themes, custom artwork and CSS overrides.

## Ask an AI coding agent

Open this folder as the workspace and give the agent a brief like this one.

> Read AGENTS.md. Create a new event called garden-night for a spring anniversary. Use Tuldok, warm English copy and eight-second slides. Keep the whole photo visible. Leave Wi-Fi blank, preserve all other events and test locally. Ask about any material details that are missing.

An agent can follow [AGENTS.md](AGENTS.md) with optional UI/UX Pro Max and design-taste-frontend skills. Neither is required to run Tipitik. Event styling and selected artwork are served to guests, so keep personal data out of them. Only reusable changes such as new themes belong in the public template.

## Release checklist for maintainers

1. Review `git diff --cached`, including sample wording, assets and dependencies. Review existing history and your commit author email before publishing.
2. Run `python3 -B check_public.py` in a Git checkout. It checks staged filenames, file modes, blank Wi-Fi defaults, the reviewed digest of every image and font, common sensitive patterns and the staged ignore rules. It cannot detect every kind of private content.
3. Build the archive below from the reviewed index. Extract it into an empty folder and run `./start.command test` inside Tipitik. Never share a copy of the working folder.

```sh
mkdir -p dist
git archive --format=zip --prefix=Tipitik/ -o dist/Tipitik.zip "$(git write-tree)"
```

After publishing, enable GitHub’s template repository option if you want others to start independent projects.

MIT licensed. The QR encoder is loaded from the host npm installation and retains its own license.

Studio uses the bundled Figtree typeface. The themes use Jost, Anybody and Archivo. All four are under the SIL Open Font License, included beside each font.
