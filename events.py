"""Create an isolated local event, or select one already on disk."""
import argparse
import json
from platform_host import ROOT, data_root, valid_id
import shutil
from pathlib import Path

ACTIVE = data_root() / '.active'


def folder(name):
    if not valid_id(name):
        raise SystemExit('Use 1–64 lowercase letters, digits or hyphens for the event ID.')
    return data_root() / 'events' / name


def selected():
    if not ACTIVE.is_file():
        raise SystemExit('Create an event first with ./start.command new my-event')
    return folder(ACTIVE.read_text(encoding='utf-8').strip())


def settings(directory):
    config = json.loads((directory / 'event.json').read_text(encoding='utf-8'))
    return validate(config)


def validate(config):
    example = json.loads((ROOT / 'event.example.json').read_text(encoding='utf-8'))
    if not isinstance(config, dict) or set(config) != set(example):
        raise SystemExit('Match the keys in event.example.json')
    for key, value in example.items():
        if isinstance(value, str) and (not isinstance(config[key], str) or not config[key].strip()):
            raise SystemExit(f'Enter text for {key}')
    if type(config['seconds']) is not int or not 2 <= config['seconds'] <= 60:
        raise SystemExit('seconds must be an integer from 2 to 60')

    return config


def choose(action, name):
    directory = folder(name)
    if action == 'new':
        if directory.exists():
            raise SystemExit('Event already exists. Use the use command to switch back.')
        directory.mkdir(parents=True, mode=0o700)
        (directory/'assets').mkdir()
        (directory/'theme.css').write_text('/* Event styling shared with guests. Keep secrets out. */\n')
        for key in ('event', 'wifi', 'design'):
            shutil.copyfile(ROOT / f'{key}.example.json', directory / f'{key}.json')
    if not directory.is_dir():
        raise SystemExit('Unknown event ID')
    settings(directory)
    ACTIVE.write_text(name + '\n', encoding='utf-8')
    print(f'Selected {name}. Edit events/{name}/event.json and wifi.json, then run ./start.command')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['new', 'use'])
    parser.add_argument('name')
    args = parser.parse_args()
    choose(args.action, args.name)
