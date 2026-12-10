#!/usr/bin/env python3
"""Optional local Gen V Unown sprite fetcher. No save or game data writes."""
import argparse
from pathlib import Path
from urllib.request import Request, urlopen

PNG = b'\x89PNG\r\n\x1a\n'
ROOT = Path(__file__).resolve().parent.parent / 'docs' / 'img' / 'unown'
SOURCE = 'https://play.pokemonshowdown.com/sprites'


def valid_png(data):
    return len(data) >= 33 and data.startswith(PNG) and data[12:16] == b'IHDR'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--form', type=int, choices=range(1, 28),
                        help='Download just one alternate form (14 = O). Default: all 27.')
    args = parser.parse_args()
    forms = [args.form] if args.form is not None else range(1, 28)
    failed = 0
    for form in forms:
        suffix = 'abcdefghijklmnopqrstuvwxyz'[form] if form < 26 else ('exclamation' if form == 26 else 'question')
        for shiny in (False, True):
            target = (ROOT / 'shiny' if shiny else ROOT) / f'201-{form}.png'
            if target.is_file() and valid_png(target.read_bytes()):
                print(f'OK existing: {target.name} ({"shiny" if shiny else "normal"})')
                continue
            source_suffix = {'exclamation': 'em', 'question': 'qm'}.get(suffix, suffix) if not shiny else suffix
            url = f'{SOURCE}/gen5{"-shiny" if shiny else ""}/unown-{source_suffix}.png'
            try:
                with urlopen(Request(url, headers={'User-Agent': 'BB2 documentation sprite fetcher'}), timeout=12) as response:
                    data = response.read(1024 * 1024 + 1)
                if len(data) > 1024 * 1024 or not valid_png(data):
                    raise ValueError('Not a valid PNG response')
                target.parent.mkdir(parents=True, exist_ok=True)
                temp = target.with_suffix('.png.tmp')
                temp.write_bytes(data)
                temp.replace(target)
                print(f'OK: {target.relative_to(ROOT)}')
            except Exception as error:
                failed += 1
                print(f'WARNING: {url}: {error}')
    if failed:
        print(f'{failed} sprite(s) unavailable; the viewer uses its local fallback.')
    else:
        print('All requested sprites are available.')
    return int(bool(failed))


if __name__ == '__main__':
    raise SystemExit(main())
