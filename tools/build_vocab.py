#!/usr/bin/env python3
"""
Bangun kosakata bawaan: data/csv/*.csv  →  js/data/vocab-bundle.js

Cara pakai (dari folder proyek):
    python tools/build_vocab.py            # bangun bundel
    python tools/build_vocab.py --check    # hanya cek & laporan, tidak menulis file

Aturan nama file CSV: harus mengandung level n1..n5, mis. n3.csv, kotoba_n5.csv, N2.csv.
Format kolom (header wajib):
    kanji,furigana,arti,penjelasan,grub_kanji,jenis,kode_mirip
Kolom ke-4 dst opsional. Urutan baris = urutan kata saat dimainkan.
"""
import csv, io, os, re, sys, glob

try:
    sys.stdout.reconfigure(encoding='utf-8')   # konsol Windows lama tidak bisa mencetak ✓ ✗ tanpa ini
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_DIR = os.path.join(ROOT, 'data', 'csv')
OUT = os.path.join(ROOT, 'js', 'data', 'vocab-bundle.js')
LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1']          # urutan dari paling mudah
KNOWN_POS = {'kk', 'kb', 'ks', 'kket', 'ksb', 'ung', 'hit'}
HEADER_KEYS = {
    'kanji': 'kanji', 'furigana': 'hira', 'hiragana': 'hira', 'hira': 'hira',
    'arti': 'arti', 'penjelasan': 'expl', 'grub_kanji': 'lvl', 'grub': 'lvl', 'level': 'lvl',
    'jenis': 'pos', 'jenis_kosakata': 'pos', 'kode_mirip': 'sim', 'kode': 'sim',
}

def norm_header(s):
    s = re.sub(r'\(.*$', '', s).strip().lower()
    return re.sub(r'[\s\-]+', '_', s).strip('_')

def level_of(path):
    m = re.search(r'n([1-5])', os.path.basename(path), re.I)
    return ('n' + m.group(1)) if m else None

def read_csv(path):
    raw = open(path, encoding='utf-8-sig').read().replace('\r\n', '\n').replace('\r', '\n')
    rows = list(csv.reader(io.StringIO(raw)))
    rows = [r for r in rows if any(c.strip() for c in r)]
    return raw, rows

def main():
    check_only = '--check' in sys.argv
    files = sorted(glob.glob(os.path.join(CSV_DIR, '*.csv')))
    if not files:
        sys.exit('Tidak ada CSV di data/csv/. Taruh n5.csv … n1.csv di sana.')
    bundle, problems, seen_global = {}, 0, {}
    for path in files:
        lv = level_of(path)
        name = os.path.basename(path)
        if not lv:
            print(f'✗ {name}: nama file harus mengandung n1..n5 — dilewati'); problems += 1; continue
        if lv in bundle:
            print(f'✗ {name}: level {lv.upper()} sudah ada dari file lain — dilewati'); problems += 1; continue
        raw, rows = read_csv(path)
        hdr = [HEADER_KEYS.get(norm_header(c), '') for c in rows[0]]
        if 'kanji' not in hdr or 'hira' not in hdr or 'arti' not in hdr:
            print(f'✗ {name}: header harus berisi kanji, furigana, arti (ditemukan: {rows[0]})'); problems += 1; continue
        col = {k: i for i, k in enumerate(hdr) if k}
        data = rows[1:]
        seen, dups, noarti, badcols = {}, 0, 0, 0
        pos_unknown, sim_count = {}, {}
        for r in data:
            get = lambda k: (r[col[k]].strip() if k in col and col[k] < len(r) else '')
            if len(r) != len(rows[0]): badcols += 1
            key = (get('kanji'), get('hira'))
            if not key[0]: continue
            dups += key in seen; seen[key] = 1
            if not get('arti'): noarti += 1
            for p in re.split(r'[+,;/|\s]+', get('pos').lower()):
                if p and p not in KNOWN_POS: pos_unknown[p] = pos_unknown.get(p, 0) + 1
            if get('sim'): sim_count[get('sim').upper()] = sim_count.get(get('sim').upper(), 0) + 1
            seen_global.setdefault(key, []).append(lv)
        singles = sorted(c for c, n in sim_count.items() if n == 1)
        print(f'✓ {name}: {lv.upper()} · {len(data)} baris · {len(seen)} kata unik · {len(sim_count)} kode mirip')
        if dups:      print(f'    ! {dups} baris duplikat (kanji+furigana sama) — akan digabung saat load')
        if noarti:    print(f'    ! {noarti} baris tanpa arti')
        if badcols:   print(f'    ! {badcols} baris jumlah kolomnya beda dari header')
        if pos_unknown: print(f'    ! kode jenis tak dikenal: {pos_unknown} (tetap tampil apa adanya)')
        if singles:   print(f'    ! kode mirip yang hanya dipakai 1 kata: {", ".join(singles[:12])}{" …" if len(singles) > 12 else ""}')
        bundle[lv] = raw.rstrip('\n') + '\n'
    cross = {k: v for k, v in seen_global.items() if len(set(v)) > 1}
    if cross:
        ex = ', '.join(f'{k[0]}({"/".join(v)})' for k, v in list(cross.items())[:8])
        print(f'ℹ {len(cross)} kata muncul di lebih dari satu level — hanya level paling mudah yang dipakai. Contoh: {ex}')
    if check_only:
        print('\n--check: tidak ada file yang ditulis.'); return
    def esc(s): return s.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')
    out = ['/* ══ KOSAKATA BAWAAN — dihasilkan oleh tools/build_vocab.py. JANGAN diedit manual; ubah CSV di data/csv/ lalu jalankan ulang. ══ */',
           'window.BUILTIN_VOCAB_CSV=window.BUILTIN_VOCAB_CSV||{};']
    for lv in LEVELS:
        if lv in bundle: out.append(f'BUILTIN_VOCAB_CSV.{lv}=`{esc(bundle[lv])}`;')
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print(f'\nDitulis: {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT)//1024} KB, level: {", ".join(l.upper() for l in LEVELS if l in bundle)})')
    if problems: print(f'{problems} masalah — cek pesan ✗ di atas.')

main()
