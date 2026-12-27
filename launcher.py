"""Console controls for the Windows portable folder."""
import os
import sys
import threading
import webbrowser


def controls(host, studio, lock, port):
    address = f'http://127.0.0.1:{port}'
    def open_page(path):
        try:
            webbrowser.open(address+path)
        except OSError:
            print('Open',address+path,'in your browser.')
    def run():
        open_page('/studio')
        while True:
            try:
                command = input('[B] Studio   [D] Display   [O] Open album   [Q] Stop > ').strip().lower()
            except EOFError:
                return
            if command in ('b','d'):
                open_page('/studio' if command=='b' else '/')
            elif command=='o':
                with lock:
                    folder = studio.directory/'photos'
                try:
                    os.startfile(str(folder))
                except OSError:
                    print('Album folder:',folder)
            elif command=='q':
                with lock:
                    if studio.busy:
                        print('Uploads in progress. Try again when finished.')
                        continue
                    studio.stopping = True
                host.shutdown()
                return
    threading.Thread(target=run,daemon=True).start()


def main():
    if sys.argv[1:] == ['--photo-worker']:
        from photo import worker
        return worker()
    try:
        from server import main as serve
        serve()
    except (OSError,ValueError,ImportError,EOFError) as exc:
        print('Tipitik could not start:',exc)
        if sys.stdin.isatty():
            input('Press Enter to close.')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
