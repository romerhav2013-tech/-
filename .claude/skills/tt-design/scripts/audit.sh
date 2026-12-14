#!/usr/bin/env bash
# TT Coach design audit: counts the known AI tells in the app.
# Run from the repository root:  bash .claude/skills/tt-design/scripts/audit.sh
# A hit is a lead, not automatically a failure: read SKILL.md section 4 for which ones are.
set -u
export LC_ALL=C.UTF-8
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
SRC="$ROOT/mobile/src"
HE="$SRC/lib/i18n/he.ts"
if [ ! -d "$SRC" ]; then echo "mobile/src not found under $ROOT"; exit 1; fi
cd "$SRC" || exit 1

section() { printf '\n== %s\n' "$1"; }
count() { printf '%-46s %s\n' "$1" "$2"; }

section "Copy (Hebrew source of truth)"
python3 - "$HE" <<'PY2'
import re, sys
rows = re.findall(r"^\s+'([^']+)':\s*'((?:[^'\\]|\\.)*)'", open(sys.argv[1], encoding='utf8').read(), re.M)
def show(label, hits):
    print(f"{label:<46} {len(hits)}")
    for k, v in hits[:4]:
        print(f"    {k}: {v[:70]}")
H = '\u05d0-\u05ea'
show("em/en dashes", [r for r in rows if re.search('[\u2014\u2013]', r[1])])
show("exclamation marks (spoken wo.say* excluded)", [r for r in rows if '!' in r[1] and not r[0].startswith('wo.say')])
show("slash gender forms", [r for r in rows if re.search(f'[{H}]/[{H}]', r[1])])
show("masculine imperative labels", [r for r in rows if re.match('(התחל|שמור|בחר|הוסף|הירשם|לחץ|צלם|פתח|נהל|שלח)( |$)', r[1])])
show("plural imperatives", [r for r in rows if re.search('(בחרו|התחילו|לחצו|צלמו|הוסיפו|שמרו|נסו)', r[1])])
show("hype words", [r for r in rows if re.search('מהפכני|חוויה חלקה|בלחיצת כפתור|משנה את כללי המשחק|מבוסס בינה מלאכותית|קסום|פורץ דרך', r[1])])
show("prefix glued to digit/Latin (ב20, הAI)", [r for r in rows if re.search(f'(^|[^{H}])[בהולמכש][0-9A-Za-z]', r[1])])
PY2

section "Emoji anywhere in src"
python3 - <<'PY'
import re, pathlib
pat = re.compile('[\U0001F300-\U0001FAFF☀-➿]')
total = 0
for p in pathlib.Path('.').rglob('*.ts*'):
    if '__tests__' in p.parts: continue
    hits = pat.findall(p.read_text(encoding='utf8'))
    if hits:
        total += len(hits)
        print(f"  {p}: {''.join(hits[:12])}")
print(f"{'emoji total':<46} {total}")
PY

section "Structure and code"
count "Alert.alert calls (destructive only)" "$(grep -rn "Alert.alert" app | wc -l)"
count "hex literals in screens (src/app)" "$(grep -rnE "['\"]#[0-9a-fA-F]{3,8}['\"]" app | wc -l)"
count "fontWeight used (Android needs fontFamily)" "$(grep -rn "fontWeight" app components | wc -l)"
count "letterSpacing set" "$(grep -rn "letterSpacing" app components | wc -l)"
count "heavy weights (fonts.heavy/black)" "$(grep -rnE "fonts\.(heavy|black)" app components | wc -l)"
count "LinearGradient uses (max 1)" "$(grep -rn "LinearGradient" app components | wc -l)"
count "useNativeDriver: false (hard fail)" "$(grep -rn "useNativeDriver: false" app components | wc -l)"
count "magic paddingTop 40-69" "$(grep -rnE "paddingTop: [4-6][0-9]\b" app components | wc -l)"
count "left/right positioning (RTL risk)" "$(grep -rnE "\b(marginLeft|marginRight|paddingLeft|paddingRight|left:|right:)" app components | wc -l)"
count "ScrollView files that also .map(" "$(grep -rl "<ScrollView" app components | xargs grep -l "\.map(" 2>/dev/null | wc -l)"

section "Palette"
grep -nE "^\s+(accent|court|bg|surface|text):" lib/theme.ts | head -12
echo
echo "Done. Compare with SKILL.md section 4 and note anything new."
