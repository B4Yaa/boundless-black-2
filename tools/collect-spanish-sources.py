#!/usr/bin/env python3
"""Collect public Pokemon localization reference files; never writes to docs/.
Usage: py tools/collect-spanish-sources.py [--out PATH]
Only public source files and their provenance are included in the output ZIP.
"""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile

POKEAPI = 'PokeAPI/pokeapi'
PKHEX = 'kwsch/PKHeX'
CSV_FILES = {
    'languages.csv': {'id', 'iso639', 'iso3166'},
    'move_names.csv': {'move_id', 'local_language_id', 'name'},
    'ability_names.csv': {'ability_id', 'local_language_id', 'name'},
    'item_names.csv': {'item_id', 'local_language_id', 'name'},
    'pokemon_species_names.csv': {'pokemon_species_id', 'local_language_id', 'name'},
    'pokemon_form_names.csv': {'pokemon_form_id', 'local_language_id'},
    'pokemon_forms.csv': {'id', 'pokemon_id'},
    'pokemon.csv': {'id', 'species_id'},
    'nature_names.csv': {'nature_id', 'local_language_id', 'name'},
    'type_names.csv': {'type_id', 'local_language_id', 'name'},
    'location_names.csv': {'location_id', 'local_language_id', 'name'},
    'region_names.csv': {'region_id', 'local_language_id', 'name'},
    'move_damage_class_prose.csv': {'move_damage_class_id', 'local_language_id', 'name'},
}
OPTIONAL_CSV = ['ability_flavor_text.csv', 'pokemon_species.csv', 'locations.csv']

def fetch(url):
    for attempt in range(2):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'BB2-Spanish-Localization-Reference/1.0', 'Accept': '*/*'})
            with urllib.request.urlopen(request, timeout=40) as response:
                return response.read()
        except (urllib.error.URLError, TimeoutError, OSError):
            if attempt:
                raise
            time.sleep(1)


def api(repo, suffix):
    url = f'https://api.github.com/repos/{repo}' + ('/' + suffix if suffix else '')
    return json.loads(fetch(url))


def revision(repo):
    meta = api(repo, '')
    commit = api(repo, 'commits/' + meta['default_branch'])
    return commit['sha'], commit['commit']['tree']['sha']


def raw(repo, sha, rel):
    return f'https://raw.githubusercontent.com/{repo}/{sha}/{urllib.parse.quote(rel, safe="/")}'


def check_csv(data, columns):
    reader = csv.DictReader(io.StringIO(data.decode('utf-8-sig'), newline=''))
    if not columns.issubset(set(reader.fieldnames or [])):
        raise ValueError(f'Unexpected CSV header: {reader.fieldnames!r}; expected {sorted(columns)}')
    if next(reader, None) is None:
        raise ValueError('CSV is empty')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=Path.home() / 'Downloads' / 'BB2-Spanish-Dictionaries.zip')
    args = parser.parse_args()
    out = args.out.expanduser().resolve()
    if out.exists():
        parser.error(f'Output already exists: {out}. Rename it or use --out with a different filename.')
    if out.suffix.lower() != '.zip':
        parser.error('--out must end in .zip')
    files = {}
    manifest = {'schema': 1, 'purpose': 'Reference only — not live BB2 data', 'repositories': {}, 'files': {}, 'warnings': []}

    def add(repo, sha, rel, dest, required=None):
        url = raw(repo, sha, rel)
        data = fetch(url)
        if required is not None:
            check_csv(data, required)
        if not data:
            raise ValueError(f'Empty file: {rel}')
        files[dest] = data
        manifest['files'][dest] = {'url': url, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
        print(f'OK {dest}', flush=True)

    print('Resolving PokéAPI revision…', flush=True)
    sha, _ = revision(POKEAPI)
    manifest['repositories'][POKEAPI] = sha
    for name, columns in CSV_FILES.items():
        add(POKEAPI, sha, 'data/v2/csv/' + name, 'pokeapi/' + name, columns)
    for name in OPTIONAL_CSV:
        try:
            add(POKEAPI, sha, 'data/v2/csv/' + name, 'pokeapi/' + name)
        except Exception as exc:
            manifest['warnings'].append(f'Optional PokéAPI file {name}: {exc}')

    # Supplement the CSV dictionaries with the game-derived localization text
    # maintained by PKHeX, including older generation location tables when present.
    # No PKHeX executable or ROM is downloaded.
    try:
        print('Resolving PKHeX reference files…', flush=True)
        sha, tree_sha = revision(PKHEX)
        manifest['repositories'][PKHEX] = sha
        tree = api(PKHEX, f'git/trees/{tree_sha}?recursive=1')
        if tree.get('truncated'):
            raise ValueError('GitHub returned a truncated PKHeX tree')
        selected = []
        for entry in tree['tree']:
            rel = entry['path']
            low = rel.lower()
            if entry['type'] != 'blob' or not low.startswith('pkhex.core/resources/text/') or not low.endswith('.txt'):
                continue
            if not re.search(r'(?:^|[/_.-])(?:en|es)(?:[/_.-]|$)', low):
                continue
            if not re.search(r'(?:abilit|move|item|species|nature|type|form|location|met|trainer|region|place|ball)', low):
                continue
            selected.append(rel)
        if not selected:
            raise ValueError('No matching English/Spanish PKHeX text resources found')
        for rel in sorted(selected):
            try:
                add(PKHEX, sha, rel, 'pkhex/' + rel)
            except Exception as exc:
                manifest['warnings'].append(f'Optional PKHeX file {rel}: {exc}')
    except Exception as exc:
        manifest['warnings'].append(f'PKHeX supplement unavailable: {exc}')

    out.parent.mkdir(parents=True, exist_ok=True)
    # All required downloads and header checks completed before creating output.
    with zipfile.ZipFile(out, 'x', compression=zipfile.ZIP_DEFLATED) as archive:
        for name, data in sorted(files.items()):
            archive.writestr(name, data)
        archive.writestr('sources.json', json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    for warning in manifest['warnings']:
        print('WARNING:', warning, file=sys.stderr)
    print(f'\nZIP created: {out}\nReference files: {len(files)}\nWarnings: {len(manifest["warnings"])}')
    print('No repository or documentation files were modified.')


if __name__ == '__main__':
    try:
        main()
    except Exception as exc:
        print(f'ERROR: {exc}', file=sys.stderr)
        sys.exit(1)
