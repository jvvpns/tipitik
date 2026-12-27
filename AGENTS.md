# Tipitik agent guide

Read DESIGN.md before changing an event or theme. Keep the workspace rooted here. The surrounding directory may contain an unrelated live event.

## Studio

The host opens /studio. The live monitor uses / and guests use /upload. Keep Studio data and edit routes loopback-only. Never send saved passwords to the editing form. Test with temporary events using --preview, including draft changes, event switching, stale saves, presentation and guest isolation. The Studio interface lives under public/studio and event state lives in studio.py. Retain the font license.

## Prepare a private event

1. Ask for missing material details together. Confirm an event ID, public title, language, tone, meaningful visual references, display orientation, timing and any approved artwork. Offer the six-second landscape layout. Never ask for passwords in chat.
2. For a new event run `./start.command new event-id` once. To select an existing event use `./start.command use event-id`. Selection affects the next start. Confirm before interrupting an active server or switching an event the host is running.
3. Change only the selected event's event.json, design.json, theme.css and approved assets/. Keep credentials with the host. Never read wifi.json, retrieve stored credentials, inspect guest images or include private names, photos or network details in tracked files, logs, screenshots or issues.
4. Treat event copy as plain text. Keep a clear explanation that uploads appear on the shared screen. Make one memorable visual choice grounded in the event. Follow DESIGN.md for layout and accessibility.
5. Run `./start.command test`. Use `./start.command --preview ventanilla --port 8181` with the appropriate pack for synthetic visual checks. Preview uses sample copy and disposable storage. To check actual private styling with host permission, run the selected event on loopback with `./start.command --ip 127.0.0.1 --port 8181`. Real-event uploads persist. Report what needs physical devices.

## Optional design skills

Use installed UI/UX Pro Max for hierarchy, contrast, touch targets and responsive checks. Use design-taste-frontend for composition, typography and critique. Read each available SKILL.md before applying it. If a skill is absent, follow DESIGN.md and disclose the gap. No installation, remote assets or new runtime libraries without permission. The app must work offline without agent tooling.

## Change shared code only for reusable improvements

- Start a public theme in themes/ following DESIGN.md. Never publish event-specific CSS or private assets by default.
- events.py manages event creation and selection. design.py validates theme inputs and maps public artwork. server.py escapes placeholders and serves explicit routes. Keep untrusted copy out of scripts and CSS.
- Preserve host-only display routes, per-launch upload checks, full-photo framing, bounded conversion, original files and separate albums. Avoid changing transport or storage during styling work.
- Use synthetic fixtures. Before publishing review the staged diff and run `python3 -B check_public.py`. Never publish or push without explicit authorization.
