# Word Qube - Word Data and Licenses

File in use: `lib/word-qube/data/words.json`

- `common`: 1,260 words. 900 classic 3-5 letter words, plus 360 extra 6-7 letter targets for the wide board. Used by the row generator. Ranked by everyday frequency.
- `accept`: 19,781 words. The classic 7,546 3-5 letter words, plus 6-7 letter words. Used to check player words. Includes all `common` words.
- Limits: lowercase A-Z only, 3 to 7 letters. Classic 5-column play still uses 3-5 letter targets.

## How the list is built

Script: `scripts/worddata/build_words.py`

1. Download the ESDB/SCOWL common US English list (size 60):
   `http://app.aspell.net/create?max_size=60&spelling=US&max_variant=1&diacritic=strip&special=hacker&special=roman-numerals&download=wordlist&encoding=utf-8&format=inline`
   Saved as `scripts/worddata/scowl60.txt`.
2. Download the English frequency list (2018) from hermitdave/FrequencyWords:
   `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_full.txt`
   (Delete this 20 MB file after the build. Download again to rebuild.)
3. Keep only lowercase 3-7 letter words in both lists. The existing 3-5 letter lists stay in place, then 6-7 letter words are added.
4. Remove a blocklist of offensive, crude, adult, violent, and rude words, plus
   names, slang, and grammar/filler words for `common`.
5. `accept` = 3-5 letter words in both lists and in the top 25,000 by frequency, plus 6-7 letter words in both lists and in the top 40,000 by frequency.
6. `common` = the 900 most frequent remaining 3-5 letter words, plus the 360 most frequent remaining 6-7 letter words (generator targets).

To rebuild: download the two input files into `scripts/worddata/`, then run
`python scripts/worddata/build_words.py` from the project root.

## License 1: English Speller Database (ESDB, previously SCOWLv2)

Source: https://wordlist.aspell.net (generated list includes the notice below)

> Copyright 2000-2026 by Kevin Atkinson
>
> Permission to use, copy, modify, distribute, and sell any part of the English
> Speller Database (ESDB, previously known as SCOWLv2), or word lists
> created from it, is hereby granted without fee, provided that the above
> copyright notice appears in all copies and that both the above copyright
> notice and this notice appear in supporting documentation. Kevin Atkinson
> makes no representations about the suitability of this database for any
> purpose. It is provided "as is" without express or implied warranty.
>
> ESDB is derived from many sources, most of which are in the Public Domain.
> Data from the Corpus of Contemporary American English (COCA) was also used.
>
> All data from COCA comes from 3-gram data that is not freely available;
> however, the usage is within the rights given by the NDA that was signed when
> purchasing the data. Data from COCA is also used in such a way that a
> separate COCA license is not required as long as this notice is preserved.
> More information on COCA is available at https://www.english-corpora.org/.

## License 2: hermitdave/FrequencyWords

Source: https://github.com/hermitdave/FrequencyWords

MIT License

> Copyright (c) 2016 Hermit Dave
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## Notes for review

- The `common` list is ranked by subtitle frequency. Some informal or awkward
  words can remain (for example "sue", "chuck", "woke"). Send changes for the
  blocklist in `build_words.py` and rebuild.
- `accept` is wider than `common`. A player word can be accepted even if the
  generator never uses it.
- The game engine only calls `lib/word-qube/words.ts`. To add a new language
  or a different list later, add a new data file and a word module next to it.
