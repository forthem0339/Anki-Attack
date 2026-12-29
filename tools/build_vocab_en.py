#!/usr/bin/env python3
"""
Build English translations for all built-in N5-N1 vocabulary:
  data/csv/*.csv + JMdict (cached in %TEMP%/anki_jmdict_cache) + data/vocab_en_overrides.json
    -> data/vocab_en.json
    -> js/data/vocab-en.js

Usage:
  python tools/build_vocab_en.py
"""
import csv, io, json, os, re, sys, tempfile, urllib.request, zipfile

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_DIR = os.path.join(ROOT, 'data', 'csv')
OVERRIDES_PATH = os.path.join(ROOT, 'data', 'vocab_en_overrides.json')
OUT_JSON = os.path.join(ROOT, 'data', 'vocab_en.json')
OUT_JS = os.path.join(ROOT, 'js', 'data', 'vocab-en.js')
CACHE_DIR = os.path.join(tempfile.gettempdir(), 'anki_jmdict_cache')
LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1']

def kata_to_hira(s):
    return ''.join(chr(ord(c) - 0x60) if '\u30a1' <= c <= '\u30f6' else c for c in s)

def hira_to_kata(s):
    return ''.join(chr(ord(c) + 0x60) if '\u3041' <= c <= '\u3096' else c for c in s)

def clean_surface(s):
    s = (s or '').strip()
    s = re.sub(r'[（(][^）)]*[）)]', '', s)
    s = s.replace('〜', '').replace('～', '').replace('…', '').replace('...', '')
    s = s.replace('・', '').replace(' ', '').replace('　', '')
    return s.strip()

def ensure_jmdict_json():
    os.makedirs(CACHE_DIR, exist_ok=True)
    cached_json = os.path.join(CACHE_DIR, 'jmdict-eng.json')
    if os.path.exists(cached_json) and os.path.getsize(cached_json) > 5_000_000:
        print(f'• Using cached JMdict: {cached_json}')
        return cached_json
    print('• Fetching latest jmdict-simplified release metadata...')
    req = urllib.request.Request(
        'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest',
        headers={'User-Agent': 'AnkiAttackVocabBuilder/1.0'}
    )
    rel = json.loads(urllib.request.urlopen(req, timeout=30).read().decode('utf-8'))
    asset = None
    for a in rel.get('assets', []):
        name = a.get('name', '')
        if name.startswith('jmdict-eng-') and not name.startswith('jmdict-eng-common-') and name.endswith('.json.zip'):
            asset = a
            break
    if not asset:
        raise RuntimeError('No jmdict-eng-*.json.zip asset found in release')
    zip_path = os.path.join(CACHE_DIR, asset['name'])
    if not os.path.exists(zip_path):
        print(f'• Downloading {asset["name"]} ({asset.get("size", 0)//1024//1024} MB)...')
        urllib.request.urlretrieve(asset['browser_download_url'], zip_path)
    print('• Extracting JMdict JSON...')
    with zipfile.ZipFile(zip_path, 'r') as zf:
        inner = [n for n in zf.namelist() if n.endswith('.json')][0]
        with zf.open(inner) as src, open(cached_json, 'wb') as dst:
            dst.write(src.read())
    return cached_json

POS_MAP = {
    'kk': {'v1', 'v5u', 'v5k', 'v5k-s', 'v5g', 'v5s', 'v5t', 'v5n', 'v5b', 'v5m', 'v5r', 'v5r-i', 'vs', 'vs-i', 'vs-s', 'vk', 'vi', 'vt', 'vz', 'v1-s', 'v5u-s'},
    'kb': {'n', 'n-adv', 'n-t', 'n-suf', 'n-pref', 'pn', 'num', 'ctr'},
    'ks': {'adj-i', 'adj-na', 'adj-no', 'adj-ix', 'adj-f', 'adj-pn', 'adj-t'},
    'kket': {'adv', 'adv-to', 'n-adv'},
    'ksb': {'conj', 'prt'},
    'ung': {'exp', 'int'},
    'hit': {'ctr', 'num'}
}

def load_jmdict_index(json_path):
    print('• Indexing JMdict entries...')
    data = json.load(open(json_path, encoding='utf-8'))
    by_kr = {}      # (k, r) -> [entry]
    by_kr_h = {}    # (kata_to_hira(k), kata_to_hira(r)) -> [entry]
    by_k = {}       # k -> [entry]
    by_r = {}       # r -> [entry]
    by_r_h = {}     # kata_to_hira(r) -> [entry]

    for ent in data.get('words', []):
        kanjis = ent.get('kanji', [])
        kanas = ent.get('kana', [])
        senses = ent.get('sense', [])
        if not senses:
            continue
        is_common = any(k.get('common') for k in kanjis) or any(r.get('common') for r in kanas)
        rec = {
            'common': is_common,
            'senses': senses,
            'has_k': len(kanjis) > 0,
            'k_texts': [k['text'] for k in kanjis],
            'r_texts': [r['text'] for r in kanas],
        }
        r_list = [r['text'] for r in kanas]
        for r in r_list:
            by_r.setdefault(r, []).append(rec)
            by_r_h.setdefault(kata_to_hira(r), []).append(rec)
        for k in kanjis:
            kt = k['text']
            by_k.setdefault(kt, []).append(rec)
            kh = kata_to_hira(kt)
            for r in r_list:
                by_kr.setdefault((kt, r), []).append(rec)
                by_kr_h.setdefault((kh, kata_to_hira(r)), []).append(rec)
    print(f'  Indexed {len(data.get("words", []))} JMdict entries.')
    return by_kr, by_kr_h, by_k, by_r, by_r_h

def pick_glosses(rec, user_pos_set, add_to=False):
    # Score senses by POS match
    scored = []
    want_tags = set()
    for p in user_pos_set:
        want_tags |= POS_MAP.get(p, set())

    for idx, s in enumerate(rec['senses']):
        glosses = [g['text'].strip() for g in s.get('gloss', []) if g.get('lang') == 'eng' and g.get('text')]
        if not glosses:
            continue
        s_pos = set(s.get('partOfSpeech', []))
        s_misc = set(s.get('misc', []))
        score = 0
        if want_tags and (s_pos & want_tags):
            score += 10
        if 'arch' in s_misc or 'obs' in s_misc:
            score -= 5
        if 'uk' in s_misc:
            score += 1
        # Prefer first senses slightly
        score -= idx * 0.5
        scored.append((score, glosses))

    if not scored:
        return ''
    scored.sort(key=lambda x: x[0], reverse=True)
    # Gather up to 3 concise unique glosses
    out = []
    seen = set()
    for _, gl in scored[:2]:
        for g in gl:
            g_clean = re.sub(r'\s+', ' ', g).strip()
            g_clean = re.sub(r'\s*\((?:usu\.|esp\.|orig\.|lit\.|e\.g\.|often|sometimes|after|with|used|for|as|to|of|in|on|at)[^)]{0,45}\)', '', g_clean, flags=re.I).strip()
            if not g_clean:
                g_clean = g.strip()
            # Skip excessively long glosses if we already have at least 1
            if len(out) >= 1 and len(g_clean) > 40:
                continue
            key = g_clean.lower()
            if key in seen:
                continue
            seen.add(key)
            if add_to and not key.startswith('to '):
                # Avoid awkward "to dependence", "to making use of", "to application"
                if re.search(r'(tion|sion|ment|ness|ance|ence|ity|ism|age|ing|ship|hood|logy|graphy|ure|cy|ty)$', key) or len(g_clean.split()) > 2:
                    out.append(g_clean)
                else:
                    out.append(g_clean)
            else:
                out.append(g_clean)
            if len(out) >= 3 or len(', '.join(out)) >= 48:
                break
        if len(out) >= 2 or len(', '.join(out)) >= 36:
            break
    # Ensure at least one gloss even if long
    if not out:
        g0 = scored[0][1][0].strip()
        return g0
    return ', '.join(out)

def best_entry(candidates, user_pos_set, prefer_exact_k=None, prefer_exact_r=None):
    if not candidates:
        return None
    want_tags = set()
    for p in user_pos_set:
        want_tags |= POS_MAP.get(p, set())
    def rank(rec):
        s = 0
        if rec['common']:
            s += 20
        if prefer_exact_k and prefer_exact_k in rec['k_texts']:
            s += 8
        if prefer_exact_r and prefer_exact_r in rec['r_texts']:
            s += 6
        if want_tags:
            if any(set(sn.get('partOfSpeech', [])) & want_tags for sn in rec['senses']):
                s += 12
        # Prefer shorter primary gloss (cleaner quiz answer)
        g0 = rec['senses'][0]['gloss'][0]['text'] if rec['senses'] and rec['senses'][0].get('gloss') else ''
        if len(g0) <= 25:
            s += 2
        return s
    return max(candidates, key=rank)

def lookup_word(k, h, pos_raw, idx):
    by_kr, by_kr_h, by_k, by_r, by_r_h = idx
    pos_set = {p.strip().lower() for p in re.split(r'[+,;/|\s]+', pos_raw or '') if p.strip()}

    # Build candidate (k, h, add_to) pairs
    k_variants = [k]
    h_variants = [h]
    ck = clean_surface(k)
    ch = clean_surface(h)
    if ck and ck != k: k_variants.append(ck)
    if ch and ch != h: h_variants.append(ch)
    if '・' in k:
        for part in k.split('・'):
            if part.strip(): k_variants.append(part.strip())
    if '／' in k or '/' in k:
        for part in re.split(r'[／/]', k):
            if part.strip(): k_variants.append(part.strip())
    if '／' in h or '/' in h:
        for part in re.split(r'[／/]', h):
            if part.strip(): h_variants.append(part.strip())

    # 1. Exact (kanji, hira)
    for kv in k_variants:
        for hv in h_variants:
            if (kv, hv) in by_kr:
                e = best_entry(by_kr[(kv, hv)], pos_set, kv, hv)
                g = pick_glosses(e, pos_set)
                if g: return g
    # 2. Kana-normalized (kanji, hira)
    for kv in k_variants:
        for hv in h_variants:
            key = (kata_to_hira(kv), kata_to_hira(hv))
            if key in by_kr_h:
                e = best_entry(by_kr_h[key], pos_set, kv, hv)
                g = pick_glosses(e, pos_set)
                if g: return g
    # 3. Handle する / な / の / に / と / で / です / ます suffixes (on kanji, kana-normalized, AND reading-only)
    suffix_rules = [
        ('する', 'する', True),
        ('します', 'します', True),
        ('な', 'な', False),
        ('に', 'に', False),
        ('の', 'の', False),
        ('と', 'と', False),
        ('で', 'で', False),
        ('を', 'を', False),
        ('が', 'が', False),
        ('は', 'は', False),
        ('だ', 'だ', False),
        ('です', 'です', False),
        ('である', 'である', False),
        ('くなる', 'くなる', False),
        ('になる', 'になる', False),
        ('がる', 'がる', True),
        ('ける', 'ける', False),
        ('すぎる', 'すぎる', False),
        ('やすい', 'やすい', False),
        ('にくい', 'にくい', False),
    ]
    is_kana_only = bool(re.fullmatch(r'[\u3040-\u30ffー〜～・\s]+', k or ''))
    for sk, sh, add_to in suffix_rules:
        if ck.endswith(sk) and ch.endswith(sh) and len(ck) > len(sk):
            bk = ck[:-len(sk)]
            bh = ch[:-len(sh)]
            if (bk, bh) in by_kr:
                e = best_entry(by_kr[(bk, bh)], pos_set | ({'kb'} if add_to else set()), bk, bh)
                g = pick_glosses(e, pos_set, add_to=add_to)
                if g: return g
            bkey = (kata_to_hira(bk), kata_to_hira(bh))
            if bkey in by_kr_h:
                e = best_entry(by_kr_h[bkey], pos_set, bk, bh)
                g = pick_glosses(e, pos_set, add_to=add_to)
                if g: return g
            if is_kana_only and kata_to_hira(bh) in by_r_h:
                cands = [r for r in by_r_h[kata_to_hira(bh)] if not r['has_k']] or by_r_h[kata_to_hira(bh)]
                e = best_entry(cands, pos_set, None, bh)
                g = pick_glosses(e, pos_set, add_to=add_to)
                if g: return g
    # 3b. Strip leading honorific お / ご (e.g. お花見 -> 花見, ご注文 -> 注文)
    for pk, ph in (('お', 'お'), ('ご', 'ご'), ('御', 'お'), ('御', 'ご')):
        if ck.startswith(pk) and ch.startswith(ph) and len(ck) > len(pk):
            bk, bh = ck[len(pk):], ch[len(ph):]
            bkey = (kata_to_hira(bk), kata_to_hira(bh))
            if bkey in by_kr_h:
                e = best_entry(by_kr_h[bkey], pos_set, bk, bh)
                g = pick_glosses(e, pos_set)
                if g: return g
            if is_kana_only and kata_to_hira(bh) in by_r_h:
                e = best_entry(by_r_h[kata_to_hira(bh)], pos_set, None, bh)
                g = pick_glosses(e, pos_set)
                if g: return g
    # 3c. Strip trailing ～ / 〜 / を + common compound verb/adj endings in JMdict (e.g. Xする without matching reading)
    if re.search(r'(する|します|した|して|な|に|の|で|と|だ|です)$', ck) and len(ck) > 2:
        bk = re.sub(r'(する|します|した|して|な|に|の|で|と|だ|です)$', '', ck)
        if bk and bk in by_k:
            e = best_entry(by_k[bk], pos_set, bk, None)
            g = pick_glosses(e, pos_set, add_to=ck.endswith(('する', 'します')))
            if g: return g
    # 3d. Trailing て/で -> dictionary lookup on stem? skip risky, keep for accurate overrides
    # 4. Handle kanji variant ヶ/ケ/が and 々
    for kv in list(k_variants):
        alt = kv.replace('ヶ', 'ケ').replace('ヵ', 'カ').replace('ヴ', 'ブ')
        alt2 = kv.replace('ケ', 'ヶ').replace('カ', 'ヵ')
        for av in (alt, alt2):
            if av != kv:
                for hv in h_variants:
                    key = (kata_to_hira(av), kata_to_hira(hv))
                    if key in by_kr_h:
                        e = best_entry(by_kr_h[key], pos_set, av, hv)
                        g = pick_glosses(e, pos_set)
                        if g: return g
    # 5. Match by reading alone ONLY if kanji == reading or kanji is kana-only
    if is_kana_only:
        for hv in h_variants:
            if hv in by_r:
                # prefer kana-only entries
                cands = [r for r in by_r[hv] if not r['has_k']] or by_r[hv]
                e = best_entry(cands, pos_set, None, hv)
                g = pick_glosses(e, pos_set)
                if g: return g
            hh = kata_to_hira(hv)
            if hh in by_r_h:
                cands = [r for r in by_r_h[hh] if not r['has_k']] or by_r_h[hh]
                e = best_entry(cands, pos_set, None, hv)
                g = pick_glosses(e, pos_set)
                if g: return g
    # 6. Exact kanji match (fallback when reading differs slightly, e.g. いい/よい or okurigana)
    for kv in k_variants:
        if kv in by_k:
            e = best_entry(by_k[kv], pos_set, kv, ch)
            g = pick_glosses(e, pos_set)
            if g: return g
    # 7. Strip する from kanji only
    if ck.endswith('する') and len(ck) > 2:
        bk = ck[:-2]
        if bk in by_k:
            e = best_entry(by_k[bk], pos_set | {'kb'}, bk, None)
            g = pick_glosses(e, pos_set, add_to=True)
            if g: return g
    # 8. Strip 〜 prefix/suffix matching reading (for suffixes/prefixes)
    if (k.startswith('〜') or k.startswith('～') or k.endswith('〜') or k.endswith('～')) and ch:
        if ch in by_r:
            cands = [r for r in by_r[ch] if any(set(s.get('partOfSpeech', [])) & {'suf', 'pref', 'ctr'} for s in r['senses'])] or by_r[ch]
            e = best_entry(cands, pos_set, ck, ch)
            g = pick_glosses(e, pos_set)
            if g: return g
    return ''

def load_all_csv_words():
    words = []
    seen = set()
    for lv in LEVELS:
        path = os.path.join(CSV_DIR, f'{lv}.csv')
        if not os.path.exists(path):
            continue
        raw = open(path, encoding='utf-8-sig').read().replace('\r\n', '\n').replace('\r', '\n')
        rows = [r for r in csv.reader(io.StringIO(raw)) if any(c.strip() for c in r)]
        hdr = [c.strip().lower() for c in rows[0]]
        ci = {name: i for i, name in enumerate(hdr)}
        ik = ci.get('kanji', 0)
        ih = ci.get('furigana', 1)
        ia = ci.get('arti', 2)
        ip = ci.get('jenis', -1)
        for r in rows[1:]:
            k = r[ik].strip() if ik < len(r) else ''
            h = r[ih].strip() if ih < len(r) else ''
            a = r[ia].strip() if ia < len(r) else ''
            p = r[ip].strip() if ip >= 0 and ip < len(r) else ''
            if not k:
                continue
            wid = f'{k}|{h}'
            if wid in seen:
                continue
            seen.add(wid)
            words.append((lv, wid, k, h, a, p))
    return words

def main():
    json_path = ensure_jmdict_json()
    idx = load_jmdict_index(json_path)
    words = load_all_csv_words()
    overrides = {}
    if os.path.exists(OVERRIDES_PATH):
        overrides = json.load(open(OVERRIDES_PATH, encoding='utf-8'))

    result = {}
    unmatched = []
    from_override = 0
    from_jmdict = 0

    for lv, wid, k, h, a, p in words:
        if wid in overrides and str(overrides[wid]).strip():
            result[wid] = str(overrides[wid]).strip()
            from_override += 1
            continue
        en = lookup_word(k, h, p, idx)
        if en:
            result[wid] = en
            from_jmdict += 1
        else:
            unmatched.append({'lv': lv, 'id': wid, 'k': k, 'h': h, 'arti_id': a, 'pos': p})

    print(f'\nTotal unique words: {len(words)}')
    print(f'  From overrides : {from_override}')
    print(f'  From JMdict    : {from_jmdict}')
    print(f'  Unmatched      : {len(unmatched)}')

    if unmatched:
        um_path = os.path.join(CACHE_DIR, 'unmatched.json')
        json.dump(unmatched, open(um_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
        print(f'  Unmatched saved to: {um_path}')
        for u in unmatched[:25]:
            print(f'    [{u["lv"]}] {u["k"]} ({u["h"]}) -> ID: {u["arti_id"]}')

    ordered = {k: result[k] for k in sorted(result.keys())}
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    json.dump(ordered, open(OUT_JSON, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    js_body = json.dumps(ordered, ensure_ascii=False, separators=(',', ':'))
    with open(OUT_JS, 'w', encoding='utf-8') as f:
        f.write('/* ══ ENGLISH TRANSLATIONS (N5–N1) — dihasilkan oleh tools/build_vocab_en.py. ══ */\n')
        f.write(f'window.BUILTIN_VOCAB_EN={js_body};\n')
    print(f'\nWritten: {os.path.relpath(OUT_JSON, ROOT)} ({os.path.getsize(OUT_JSON)//1024} KB)')
    print(f'Written: {os.path.relpath(OUT_JS, ROOT)} ({os.path.getsize(OUT_JS)//1024} KB)')

if __name__ == '__main__':
    main()
