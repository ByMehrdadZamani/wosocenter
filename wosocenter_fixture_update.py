#!/usr/bin/env python3
"""Apply the WosoCenter fixture UI update from the repository root.
Usage: python3 wosocenter_fixture_update.py [--check] [--patch]
--check validates anchors without modifying files; --patch prints a unified diff.
"""
from pathlib import Path
import argparse
import difflib

CHANGES = {
    'app.js': [
        ("state.matches.push({...last,league:'',time:''", "state.matches.push({...last,league:last?.league??'',time:''"),
    ],
    'fixture-reorder.js': [
        ("  function rememberOpen() {", """  function syncLeague(card, value) {
    const meta=card?.querySelector('.fixture-match-meta'), time=meta?.querySelector('.fixture-match-time');
    if(!meta||!time)return;
    let label=meta.querySelector('.fixture-match-league');
    if(!label){label=el('span','fixture-match-league');label.dir='auto';meta.insertBefore(label,time);}
    const name=String(value??'').trim();label.textContent=name;label.title=name;label.hidden=!name;
  }
  function rememberOpen() {"""),
        ("      if (!card.querySelector('.fixture-match-head')) upgradeLegacy(card,m,i);", "      if (!card.querySelector('.fixture-match-head')) upgradeLegacy(card,m,i);\n      syncLeague(card,m.league);"),
        ("  list.addEventListener('input',e=>{if(e.target.dataset.field==='time'){const b=e.target.closest('.game-editor')?.querySelector('.fixture-match-time bdi');if(b)b.textContent=e.target.value||'—';}});", "  list.addEventListener('input',e=>{const card=e.target.closest('.game-editor');if(e.target.dataset.field==='time'){const b=card?.querySelector('.fixture-match-time bdi');if(b)b.textContent=e.target.value||'—';}else if(e.target.dataset.field==='league'){syncLeague(card,e.target.value);}});"),
        ("      #wosoClubCountries{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 11px;padding:0 1px 2px}", "      #wosoClubCountries{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:5px;margin:0 0 12px;padding:6px;border:1px solid var(--edge);background:var(--panel2);border-radius:12px}"),
        ("      #wosoClubCountries button{flex:0 0 auto;border:1px solid var(--edge);background:var(--input);color:var(--text);border-radius:8px;padding:6px 9px;min-height:32px;font:inherit;font-size:11px;font-weight:650;white-space:nowrap;line-height:1.45}", "      #wosoClubCountries button{min-width:0;border:1px solid transparent;background:var(--input);color:var(--text);border-radius:8px;padding:7px 5px;min-height:34px;font:inherit;font-size:11px;font-weight:650;white-space:normal;line-height:1.45;cursor:pointer}\n      #wosoClubCountries button:hover,#wosoClubCountries button:focus-visible{border-color:var(--violet)}"),
        ('      #wosoClubCountries button[aria-pressed="true"]{border-color:var(--violet);color:var(--violet);background:color-mix(in srgb,var(--violet) 12%,var(--panel2))}', '      #wosoClubCountries button[aria-pressed="true"]{border-color:var(--violet);color:var(--violet);background:color-mix(in srgb,var(--violet) 15%,var(--panel2));font-weight:800;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--violet) 25%,transparent)}'),
        ("      #assetResults .woso-club-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:5px 3px 4px;border-bottom:1px solid var(--edge);font-size:12px;line-height:1.5;color:var(--text);font-weight:750}", "      #assetResults .woso-club-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:8px 10px;border:1px solid var(--edge);border-inline-start:3px solid var(--violet);border-radius:9px;background:color-mix(in srgb,var(--violet) 7%,var(--panel2));font-size:12px;line-height:1.5;color:var(--text);font-weight:800}"),
        ("      #assetResults .woso-club-heading small{font-size:10px;font-weight:500;color:var(--muted)}", "      #assetResults .woso-club-heading small{font-size:10px;font-weight:650;color:var(--muted);background:var(--input);border:1px solid var(--edge);border-radius:20px;padding:2px 7px;white-space:nowrap}"),
        ("        #wosoClubCountries{gap:4px;margin-bottom:9px}", "        #wosoClubCountries{grid-template-columns:repeat(auto-fit,minmax(72px,1fr));gap:4px;margin-bottom:9px;padding:5px}"),
        ("        #wosoClubCountries button{padding:6px 7px;min-height:34px;font-size:10px}", "        #wosoClubCountries button{padding:6px 4px;min-height:36px;font-size:11px}"),
    ],
    'fixture-reorder.css': [
        ("#gamesList .fixture-match-number,.woso-fixture-float .fixture-match-number{font-size:10px;font-weight:650;color:var(--muted)}", """#gamesList .fixture-match-number,.woso-fixture-float .fixture-match-number{font-size:10px;font-weight:650;color:var(--muted);flex:none}
#gamesList .fixture-match-league,.woso-fixture-float .fixture-match-league{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:750;color:var(--violet);text-align:end}
#gamesList .fixture-match-league[hidden],.woso-fixture-float .fixture-match-league[hidden]{display:none}
#gamesList .fixture-match-time,.woso-fixture-float .fixture-match-time{flex:none}"""),
    ],
    'fixture.html': [
        ('app.js?v=6.11.0', 'app.js?v=6.11.1'),
        ('fixture-reorder.js?v=1.0.1', 'fixture-reorder.js?v=1.0.2'),
        ('fixture-reorder.css?v=1.0.0', 'fixture-reorder.css?v=1.0.1'),
    ],
}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--patch', action='store_true')
    args = parser.parse_args()
    updates = {}
    for filename, replacements in CHANGES.items():
        path = Path(filename)
        if not path.is_file():
            parser.exit(1, f'Missing {filename}. Run from the repository root.\n')
        old = path.read_bytes().decode('utf-8')
        newline = '\r\n' if '\r\n' in old else '\n'
        new = old
        for before, after in replacements:
            before = before.replace('\n', newline)
            after = after.replace('\n', newline)
            count = new.count(before)
            if count != 1:
                parser.exit(1, f'{filename}: expected one anchor, found {count}. No files changed.\nAnchor: {before[:120]}\n')
            new = new.replace(before, after, 1)
        updates[path] = (old, new)
    if args.patch:
        for path, (old, new) in updates.items():
            print(''.join(difflib.unified_diff(old.splitlines(keepends=True), new.splitlines(keepends=True), fromfile=f'a/{path}', tofile=f'b/{path}')), end='')
    elif args.check:
        print('All 15 source anchors verified; no files modified.')
    else:
        for path, (_, new) in updates.items():
            path.write_bytes(new.encode('utf-8'))
            print(f'Updated {path}')
        print('Review with git diff; then test fixture.html before committing.')

if __name__ == '__main__':
    main()
