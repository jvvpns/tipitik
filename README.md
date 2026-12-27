<img src="public/studio/logo.svg" width="64" alt="Tipitik shell rosette">

# Tipitik Studio

**Tipon. Pitik. Handumanan.**

Turn a Mac and a monitor into a shared event album. Guests join Wi-Fi, scan the upload code and contribute photos from their phones. The host can personalize the welcome screen, preview the guest experience and present a looping slideshow. Photos stay on the host Mac.

![Tipitik Studio with the Ventanilla theme, its editor and a temporary example event](docs/studio.jpg)

## Requirements

Use a Mac with Python 3.9+, Apple command line tools including clang, and Node with npm on PATH. The QR helper uses npm’s bundled qrcode-terminal/vendor/QRCode. Run `./start.command test` first to check compatibility. The launcher does not install anything. Phones need a recent browser.

## Try the studio

On macOS, open Terminal in this folder and run

```sh
./start.command --preview ventanilla --port 8181
```

Open [Studio on this Mac](http://127.0.0.1:8181/studio). Try switching designs and creating an event. Use the Wi-Fi tab's upload link on the same Mac to try a photo. The preview is temporary and loopback-only. Control–C discards preview events and photos. Existing albums stay untouched.

## Host an event

1. Connect the Mac to the event Wi-Fi. Double-click **start.command** or run `./start.command` in Terminal. Keep Terminal open. If port 8080 is in use, run `./start.command --port 8081` and follow the printed Studio link.
2. Open [Tipitik Studio](http://127.0.0.1:8080/studio) on the Mac. The first launch creates a persistent starter event. Select **New event** to start a fresh album, or choose an existing event from the title menu.
3. Choose a theme in **Design**. Adjust the typeface, accent, motion and the dimming around photos. **Your own frame** accepts a PNG, JPG or WebP up to 8 MiB. See [Use your own frame](#use-your-own-frame). **Photo position** moves or resizes the space for photos. Drag the outline on the Slideshow preview, or use arrow keys and Shift with arrow keys. Use **Details** to change the invitation, phone copy and slide duration.
4. In **Wi-Fi**, enter the network name and password locally. No credentials are retrieved from the system. The password field stays blank after saving. Leave it blank to keep the existing password for the same network. For later events choose a network under **Use saved Wi-Fi** and save. The password is copied between event folders on this Mac and never shown. Anyone who photographs the QR can recover the credentials.
5. Use **Welcome**, **Slideshow** and **Phone** to review the draft. The slideshow preview shows the latest photo and saved QR settings. **Save changes** updates the live display. Refresh an already open guest page to see new wording or styling.
6. Move the browser to the monitor and choose **Present**. Press Escape or use Exit presentation to return. For separate displays, keep Studio on the laptop and open [the live album](http://127.0.0.1:8080/) in a second window on the monitor. Use Control–Command–F for browser fullscreen.
7. **Event activity** shows total photos, current upload requests, available storage and the six latest photos. Finish active uploads before switching events. Guests should rescan after a switch or restart. Press Control–C in Terminal to stop.

## Use your own frame

Design a landscape picture in Canva or any editor and leave an empty area for the photos. 1920×1080 or 1600×1000 works well. Export a PNG with a transparent window, or leave the window plain white.

1. In **Design**, choose **Your own frame** or drop the file onto the preview.
2. Studio finds the empty window and picks a surround color from the artwork's edge. Drag the outline or its corner to adjust it. With the keyboard, arrow keys move it and Shift with arrow keys resizes it.
3. Choose **Background** instead of **Frame** if the picture has no window. It is dimmed and photos sit on top.
4. Save.

Both QR codes sit beside the artwork. To place them on it, leave clear space for two codes in your design and choose **QR codes**, then **On artwork**. Drag each code or its corner on the preview. Codes keep a white card, stay large enough to scan and cannot overlap the photo window, each other or the edge. This needs landscape artwork close to 16:9. **Beside artwork** puts them back.

Photos always appear whole and in front of the artwork, so a design cannot cover a face or a code. Studio accepts pictures only, not HTML or CSS, because guests' phones open whatever is uploaded. Leave QR codes out of the picture.

## Local files

Each event gets its own folder under `events/`. Back up that folder privately. Originals in photos/ may include location metadata. The slides/ folder stores oriented JPEG copies for display. The Wi-Fi settings are local plaintext. Clear them in Studio and save after the event.

For terminal setup, `./start.command new summer-social` creates and selects a new event. Use `./start.command use summer-social` to switch back before launch. Restart after hand-editing files. Events saved with an earlier theme open in the closest new one. A theme.css written for an earlier theme may need adjusting. [DESIGN.md](DESIGN.md) covers the three included themes, custom artwork and CSS overrides.

## Ask an AI coding agent

Open this folder as the workspace and give the agent a brief like this one.

> Read AGENTS.md. Create a new event called garden-night for a spring anniversary. Use Tuldok, warm English copy and eight-second slides. Keep the whole photo visible. Leave Wi-Fi blank, preserve all other events and test locally. Ask about any material details that are missing.

An agent can follow [AGENTS.md](AGENTS.md) with optional UI/UX Pro Max and design-taste-frontend skills. Neither is required to run Tipitik. Event styling and selected artwork are served to guests, so keep personal data out of them. Only reusable changes such as new themes belong in the public template.

## Rehearse

- The test uses isolated temporary events, fake credentials and port 18176 on loopback. It exercises 25 tiny concurrent PNG uploads, conversion, invalid input, restart persistence, separate albums, stale pages and theme rendering. It does not measure real phone throughput.
- For practice create a separate rehearsal event. Scan both codes on real phones, take a photo and choose several portrait and landscape photos. Check the live count, uncropped display, pause, resume, loop and restart. New photos take priority at the next transition. At six seconds each, 25 photos take 2½ minutes.
- For local preview only run `./start.command --ip 127.0.0.1`. For the venue the launcher tries en0 then en1. If the printed address is wrong, specify the Mac's actual local IPv4 address with `./start.command --ip 192.168.1.23`. Add `--port 8081` for a busy port. Guest isolation and firewalls can prevent phones reaching the Mac.
- Use JPEG, PNG or HEIC, up to 30 MiB and 100 megapixels per file. Three conversions run at a time. Keep the upload page open until confirmation. Make sure the Mac has space for originals and previews.

## Privacy and publication

Use a trusted LAN. Anyone who can reach the upload page can contribute without moderation. HTTP is unencrypted. The display, QR codes and album are loopback-only. The session identifier prevents accidental cross-event uploads and is visible to guests. The app has no removal control.

Keep guest photos, network settings and local event folders out of issues, pull requests and screenshots. Use a disposable preview with fictional details for public examples. The included test uses dummy network values.

### Release checklist for maintainers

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
