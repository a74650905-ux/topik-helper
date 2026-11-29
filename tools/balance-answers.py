#!/usr/bin/env python3
"""Balance answer positions (1-4) across each track by swapping options in place.

The app also shuffles options while building a session, but the bank itself should not
lean on one position: a review pass over the data should see an even spread.

Insert items are skipped: their options are the position marks ①~④ and swapping them
would change the question. Long-set pairs share a passage and are treated independently.

Run from the repo root: python3 tools/balance-answers.py
"""
import json
import os

DATA = 'src/data'
EXAM = os.path.join(DATA, 'exam')
FILES = ['q-v1', 'q-reading-1', 'q-reading-2', 'q-listening']


def load_all():
    items = []
    for name in FILES:
        p = os.path.join(DATA, name + '.json')
        with open(p, encoding='utf-8') as f:
            rows = json.load(f)
        for i, q in enumerate(rows):
            items.append({'src': p, 'row': i, 'q': q})
    for name in sorted(os.listdir(EXAM)):
        if not name.endswith('.json'):
            continue
        p = os.path.join(EXAM, name)
        with open(p, encoding='utf-8') as f:
            rows = json.load(f)
        for i, q in enumerate(rows):
            items.append({'src': p, 'row': i, 'q': q})
    return items


def targets(total):
    base, rem = divmod(total, 4)
    return [base + (1 if i < rem else 0) for i in range(4)]


def main():
    items = load_all()
    changed = 0
    for tier in ['b', 'i', 'a']:
        group = [x for x in items if x['q']['tier'] == tier]
        tgt = targets(len(group))
        have = [0, 0, 0, 0]
        movable = []
        for x in group:
            q = x['q']
            if q['type'] == 'insert':
                have[q['ans']] += 1  # fixed position mark
            else:
                movable.append(x)
        # remaining slots after the fixed insert items
        need = [tgt[i] - have[i] for i in range(4)]
        if min(need) < 0:
            raise SystemExit('insert items already exceed target for %s: %s' % (tier, need))
        slots = []
        for i, n in enumerate(need):
            slots.extend([i] * n)
        # deterministic interleave 0,2,1,3 to avoid runs of the same position
        slots.sort(key=lambda v: (v * 2) % 4)
        if len(slots) != len(movable):
            raise SystemExit('slot count mismatch for %s: %d vs %d' % (tier, len(slots), len(movable)))
        for x, want in zip(movable, slots):
            q = x['q']
            cur = q['ans']
            if cur != want:
                opts = q['opts']
                opts[cur], opts[want] = opts[want], opts[cur]
                q['ans'] = want
                changed += 1
    # write back per source file
    by_src = {}
    for x in items:
        by_src.setdefault(x['src'], {})[x['row']] = x['q']
    for src, rows in by_src.items():
        out = [rows[i] for i in range(len(rows))]
        with open(src, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print('moved answer positions:', changed)

    from collections import Counter
    for tier in ['b', 'i', 'a']:
        c = Counter(x['q']['ans'] for x in items if x['q']['tier'] == tier)
        print(tier, [c[i] for i in range(4)])


if __name__ == '__main__':
    main()
