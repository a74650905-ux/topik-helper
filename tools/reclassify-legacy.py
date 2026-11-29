#!/usr/bin/env python3
"""One-time migration (v3 -> v4): tag the 101 legacy questions with tier + exam item number.

The app now runs three exam tracks: beginner (TOPIK I), intermediate and advanced
(TOPIK II). Existing items keep their generated ids so saved wrong-answer notes still
resolve; they only gain `tier` ('b'|'i'|'a') and `no` (the item number inside the track:
beginner 1-30 listening / 31-70 reading, intermediate & advanced 1-50 / 51-100).

Run from the repo root: python3 tools/reclassify-legacy.py
"""
import json
import os

D = 'src/data'

# (file, index in file) -> (tier, item number)
ASSIGN = {}


def put(f, idx, tier, no):
    ASSIGN[(f, idx)] = (tier, no)


# q-v1: vocabulary / grammar blanks
for i, no in zip(range(0, 4), range(31, 35)):
    put('q-v1', i, 'b', no)          # 머리가 아파서 / 코트 / 긴장 / 신뢰
for i, no in zip(range(4, 10), range(51, 57)):
    put('q-v1', i, 'i', no)          # 경험이 풍부한 ... 의연한
for i, no in zip(range(10, 15), range(37, 42)):
    put('q-v1', i, 'b', no)          # 에 / 먹고 / 를 / 것 / 한 덕분에
for i, no in zip(range(15, 20), range(60, 65)):
    put('q-v1', i, 'i', no)          # 아무리 바빠도 ... 음에도

# q-reading-1: synonym, antonym, topic, main idea, detail match
for i, no in zip([0, 1, 2, 4], range(42, 46)):
    put('q-reading-1', i, 'b', no)
put('q-reading-1', 3, 'i', 68)
for i, no in zip(range(5, 10), range(71, 76)):
    put('q-reading-1', i, 'i', no)
for i, no in zip([10, 13, 14], range(65, 68)):
    put('q-reading-1', i, 'b', no)
for i, no in zip([11, 12], range(76, 78)):
    put('q-reading-1', i, 'i', no)
for i, no in zip([17, 18], range(68, 70)):
    put('q-reading-1', i, 'b', no)
for i, no in zip([15, 16, 19], range(78, 81)):
    put('q-reading-1', i, 'i', no)
for i, no in zip(range(20, 25), range(55, 60)):
    put('q-reading-1', i, 'b', no)

# q-reading-2: order, insert, attitude, practical, long sets
for i, no in zip(range(0, 5), range(50, 55)):
    put('q-reading-2', i, 'b', no)
for i, no in zip(range(5, 10), range(81, 86)):
    put('q-reading-2', i, 'i', no)
for i, no in zip(range(10, 15), range(86, 91)):
    put('q-reading-2', i, 'i', no)
for i, no in zip(range(15, 20), range(60, 65)):
    put('q-reading-2', i, 'b', no)
for i, no in zip(range(20, 26), range(95, 101)):
    put('q-reading-2', i, 'i', no)

# q-listening: all 30 are TOPIK I level, numbered 1-30 in file order
for i in range(30):
    put('q-listening', i, 'b', i + 1)

FILES = ['q-v1', 'q-reading-1', 'q-reading-2', 'q-listening']
ORDER = ['id', 'type', 'tier', 'area', 'no', 'setId', 'body', 'prompt', 'lines', 'stem', 'opts', 'ans', 'ex']


def reorder(q):
    out = {k: q[k] for k in ORDER if k in q}
    for k in q:
        if k not in out:
            out[k] = q[k]
    return out


def main():
    seen = {}
    for f in FILES:
        path = os.path.join(D, f + '.json')
        with open(path, encoding='utf-8') as fh:
            rows = json.load(fh)
        area = 'listen' if f == 'q-listening' else 'read'
        for i, q in enumerate(rows):
            tier, no = ASSIGN[(f, i)]
            q['tier'] = tier
            q['area'] = area
            q['no'] = no
            q.pop('levels', None)
            key = (tier, area, no)
            if key in seen:
                raise SystemExit('duplicate item number %s (%s[%d] and %s)' % (key, f, i, seen[key]))
            seen[key] = '%s[%d]' % (f, i)
        with open(path, 'w', encoding='utf-8') as fh:
            json.dump([reorder(q) for q in rows], fh, ensure_ascii=False, indent=1)
            fh.write('\n')
        print('tagged', path, len(rows))

    from collections import Counter
    c = Counter((t, a) for (t, a, n) in seen)
    print(sorted(c.items()))


if __name__ == '__main__':
    main()
