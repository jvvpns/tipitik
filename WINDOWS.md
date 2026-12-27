# Tipitik Studio · Windows beta.2 test build

For Windows 11 x64. This unsigned development build is separate from the macOS release. Test with disposable pictures before using it for a real gathering. Do not disable Windows security controls.

## Host a rehearsal

1. Extract the entire Tipitik-Windows-x64.zip. Keep the executable and its _internal folder together. Open Tipitik Studio.exe. Keep the console open.
2. Choose the number beside the private IPv4 address of your event network. Use 0 for this PC only, or enter the address manually if an adapter is missing. Check Windows network properties if several addresses appear. A VPN or a guest network with device isolation can prevent uploads.
3. Studio opens locally in your default browser. If it does not, enter B or follow the printed Studio URL. Use New event for an empty album. Fill in Wi-Fi settings locally, save, and try both QR codes. The second code needs the phone on the same reachable network.
4. Enter D to open the display on this PC, move the window to the HDMI screen and press F11. Use O for the current album's original photos. Press Enter after each console command. When uploads finish, enter Q to stop.
5. Use a trusted network. The app does not change firewall rules. Check local policy if Windows blocks the connection. HTTP is unencrypted. Anyone who can reach the guest URL can contribute without moderation.

## Storage and updates

Open %LOCALAPPDATA%\\Tipitik in Explorer. Events and their original images, slide previews and plaintext Wi-Fi settings live here, separately from the extracted application. Back up this folder privately. Clear Wi-Fi settings in Studio when finished. Close the app before extracting updates to a new folder. Run only one instance per user profile.

For a disposable local preview in PowerShell run `& '.\\Tipitik Studio.exe' --preview capiz`. For a particular adapter and port use `& '.\\Tipitik Studio.exe' --ip 192.168.1.23 --port 8081` with the PC's actual private IP address. If no port is specified, Tipitik tries ports 8080 through 8100.

## Build and verify

Use a clean Windows x64 checkout and Python 3.12. The following optional developer steps install build dependencies only in the virtual environment. The packaged app should not need Python, Node or admin rights.

```powershell
py -3.12 -m venv .venv
.\\.venv\\Scripts\\python.exe -m pip install --only-binary=:all: -r requirements-windows.txt
.\\.venv\\Scripts\\python.exe -m unittest -v test_platform
.\\.venv\\Scripts\\python.exe test.py
.\\.venv\\Scripts\\python.exe build_windows.py
```

The windows-beta.2 branch tests source and packaged builds with synthetic data. A passing CI run is only a development milestone. Before a public release, review native codec redistribution and bundled notices, signing, clean-machine launch, real iPhone HEIC orientation, Android batches, QR scanning, Windows firewall behavior and multi-monitor playback. The early test ZIP should not replace the stable event setup.
