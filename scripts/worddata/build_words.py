"""Build the Word Qube word list.

Inputs (in this folder):
  scolw60.txt  - ESDB/SCOWL common US English list (size 60), downloaded from
                 https://app.aspell.net/create (see header in file for license).
  en_full.txt  - English word frequency list from hermitdave/FrequencyWords
                 (MIT License, see freq_license.txt).

Output:
  ../../lib/word-qube/data/words.json

Rules:
  - Letters only, lowercase, 3 to 5 letters.
  - accept: words in the ESDB common list and in the frequency list, minus blocklist.
  - common: the most frequent 1200 of accept, minus a short non-game list.
"""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "lib" / "word-qube" / "data" / "words.json"

MIN_LEN, MAX_LEN = 3, 5
COMMON_SIZE = 900
FREQ_LIMIT = 25000  # accept words must be in the top N of the frequency list

# Words that are offensive, crude, or adult. Keep the game safe for children.
BLOCK = set("""
ass asses arse arsed arses
bastard bastards bitch bitches bitchy bollock bollocks boner boob boobs
booby cock cocks cocky crap crappy cum cunt cunts
damn damned dick dicks dicky dildo dildos douche dumbass dyke dykes
fag fags faggot faggots fagot fagots fuck fucked fucker fuckers fucking fucks
gay gays goddamn
hell homo homos horny
jerk jerks jizz
kike kikes
milf
nazi nazis nigga niggas nigger niggers nuts
orgasm orgasms
penis penises piss pissed pisses puss pussy
rape raped raper rapers rapes rapist rapists retard retards
semen sex sexes sexy shag shagged shagging shit shits shitty slut sluts
sod sodded sodding spic spics spick spicks spik spiks
tard tards tit tits titty twat twats
vagina vaginas
wang whore whores wank wanked wanking wanks
""".split())

# Words that are valid but poor row targets for a children's game:
# abbreviations, grammar/function words, informal speech, and violent or rude words.
NOT_COMMON = set("""
aka etc via www http https com org net edu gov mil inc ltd llc

# grammar / function words
the and for are but not you all any can had her was one our out has him his how who did its let she too use
that this have your with just there here they like will got what when from would them where were take then been could need more down make very never only over said even much doing these into still their again maybe must other wait after than away does ever which done every being came may might same else such also while since both once used knew yet

# informal speech and filler
yeah gonna wanna gotta outta kinda sorta hafta dunno lemme gimme cuz cos wow whoa yay huh nah ugh ooh aha hmm hey bye okay ok yeah yep nope guy guys sir pal dude folks ain y'all

# violence, rude, or adult-adjacent
kill killed kills killer dead die died dies death gun guns shot shots shoot stab blood war wars fight fights hate hated stupid dumb dumbest butt butts suck sucks sucked sucks god goddamn sin sins liar lie lies liar
beer wine drunk drugs drug pills naked adult lover screw bang bust guts pee evil demon devil curse slave bomb knife sword steal stole thief crime jail cops cop gang smoke wound

# names (people and places)
john jack mike miles tom peter max harry bob nick jimmy tony ray lee billy bobby roger maria smith josh ted dean jenny rick hank eve joey terry drew molly duke carol sally jean jay teddy mason china japan roman don buddy mac

# slang, interjections, short forms
aah shh bleep yup gee gosh bravo thee thou thy aye madam doc sec per babe fella bro

# religion (keep the game neutral)
lord holy pray bless amen devil demon curse faith gods
""".split())

def load_freq():
    freq = {}
    with open(HERE / "en_full.txt", encoding="utf-8") as f:
        for line in f:
            parts = line.split()
            if len(parts) != 2:
                continue
            w, c = parts
            if re.fullmatch(r"[a-z]{%d,%d}" % (MIN_LEN, MAX_LEN), w) and w not in BLOCK:
                freq[w] = int(c)
    return freq

def load_scowl():
    words = set()
    with open(HERE / "scowl60.txt", encoding="utf-8") as f:
        for line in f:
            w = line.strip()
            if re.fullmatch(r"[a-z]{%d,%d}" % (MIN_LEN, MAX_LEN), w):
                if w not in BLOCK:
                    words.add(w)
    return words

def main():
    freq = load_freq()
    scolw = load_scowl()

    # accept: real common words in the top of the frequency list
    by_freq = sorted(freq.items(), key=lambda kv: (-kv[1], kv[0]))
    top = [w for w, _ in by_freq[:FREQ_LIMIT]]
    accept = sorted(scolw & set(top))

    # common: most frequent accept words, for row generation
    common = [w for w in top if w in scolw and w not in NOT_COMMON][:COMMON_SIZE]
    common_set = set(common)

    # extra guard: every common word must be in accept
    common = [w for w in common if w in set(accept)]

    data = {
        "meta": {
            "source": "ESDB/SCOWL size 60 (US) + hermitdave/FrequencyWords 2018 en_full",
            "license": "ESDB: permissive, copyright notice required (see docs/WORD-DATA.md). FrequencyWords: MIT.",
            "minLength": MIN_LEN,
            "maxLength": MAX_LEN,
            "acceptCount": len(accept),
            "commonCount": len(common),
        },
        "common": common,
        "accept": accept,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")

    print("accept:", len(accept), "common:", len(common))
    print("json bytes (no spaces):", OUT.stat().st_size)
    for n in range(MIN_LEN, MAX_LEN + 1):
        print("common len", n, ":", sum(1 for w in common if len(w) == n))
    (HERE / "common_preview.txt").write_text("\n".join(common), encoding="utf-8")

if __name__ == "__main__":
    sys.exit(main())
