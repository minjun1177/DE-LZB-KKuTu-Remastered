# Special Rules

Special rules change how a [game mode](./GAME_MODES.md) is played. The host turns them on
when creating a room or changing its settings. There are 23 of them, plus the choice of
topics. This document explains what each one does and what happens when you combine them.

> 한국어 버전: [`SPECIAL_RULES.ko.md`](./SPECIAL_RULES.ko.md)
>
> See also: [Game modes](./GAME_MODES.md) · [XP, ping and items](./REWARDS.md)

## 1. All special rules

**Code** is used in `const.js` and in the [settings code](./GAME_MODES.md#settings-code).
**Key** is the name in `room.opts`, which the game code reads as `my.opts.<key>`.

### Which words are allowed

| Code | Key | Name on screen | Korean name | Effect |
|------|-----|----------------|-------------|--------|
| `man` | `manner` | Manner | 매너 | Killer words are never allowed. Without this rule, only the first word of a round is checked. |
| `ext` | `injeong` | Flexible | 어인정 | The words of the [injeong groups](./GAME_MODES.md#12-topics) are allowed as well. |
| `nni` | `nonoinjeong` | Flex. Only | 어인정만 | Only injeong words are allowed. Turn on Flexible as well; SokSok does not need it. |
| `loa` | `loanword` | Native | 우리말 | No loanwords. |
| `str` | `strict` | Strict | 깐깐 | Only standard nouns. No dialect, old or North Korean words, and no words that are written with a space. |
| `unk` | `unknown` | Non-dictionary | 비사전 | Words that are not in the dictionary are allowed, from two characters. |
| `ggu` | `ggangganunknown` | Strict Non-dictionary | 깐깐한 비사전 | The same, but only complete Korean syllables: `가뷁` is allowed, `가ㅋ` is not. |
| `nam` | `nicknam` | Nickname | 닉네임 | Nicknames of users on this server are allowed. |

### Word length and points

| Code | Key | Name on screen | Korean name | Effect |
|------|-----|----------------|-------------|--------|
| `mis` | `mission` | Mission | 미션 | Words with the [mission letter](#4-mission-letters) earn bonus points. |
| `ezm` | `easymission` | Easy Mission | 쉬운 미션 | More common mission letters come up. Only works together with Mission. |
| `k32` | `sami` | 3232 | 3232 | Words of three and two letters alternate. Every round starts with three. |
| `onl` | `onlylong` | Only Long | 장문 | Only words of seven letters or more. |
| `ons` | `onlyshort` | Only Short | 단문 | Only words of five letters or fewer. |
| `no2` | `no2` | No 2-letter | 2글자 금지 | Words need at least three letters. |

### How you type

| Code | Key | Name on screen | Korean name | Effect |
|------|-----|----------------|-------------|--------|
| `wcw` | `morse` | Morse Code | 모스부호 | Enter words in [Morse code](#morse-code-wcw). |
| `wpn` | `phonetic` | Phonetic | 포네틱 | Enter words in the [phonetic alphabet](#phonetic-alphabet-wpn). |
| `hyt` | `hanyungta` | Ko/En Keys | 한영타 | Text typed in the wrong keyboard mode is [converted](#koen-keys-hyt). |
| `muu` | `muuu` | Muu | 머 | `머` and `대` are [swapped](#muu-muu). |

### Typing battle, drawing quiz and topics

| Code | Key | Name on screen | Korean name | Effect |
|------|-----|----------------|-------------|--------|
| `prv` | `proverb` | Proverb | 속담 | Whole proverbs instead of words. |
| `low` | `longword` | Long Word | 긴 단어 | Words of 6–12 letters. |
| `hrd` | `hard` | Hard Word | 어려운 단어 | Four random Korean syllables. |
| `sht` | `short` | Short | 짧음 | Shorter words to draw, see [the drawing quiz](./GAME_MODES.md#8-drawing-quiz-kdg-edg). |
| `ulm` | `unlimited` | Infinite | 무한정 | No upper limit for the length of the words to draw. |
| `ijp` | `injpick` | Select Topic | 주제 선택 | Not a switch but a list of [topics](./GAME_MODES.md#12-topics). At least one is required. |

## 2. Which mode has which rule

| | KSH | KKT | KAP | ESH | EKT | HUN | KDA | EDA | CSQ | KDG | EDG | KCW | KSS | ESS | KTY | ETY |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `man` Manner | ● | ● | ● | | ● | | | | | | | | | | | |
| `ext` Flexible | ● | ● | ● | ● | ● | ● | | | | | | | | | | |
| `nni` Flex. Only | ● | ● | ● | ● | ● | ● | | | | | | | ● | ● | | |
| `loa` Native | ● | ● | ● | | | ● | | | | | | | | | | |
| `str` Strict | ● | ● | ● | | | ● | | | | | | | | | | |
| `unk` Non-dictionary | ● | ● | ● | ● | ● | | | | | | | | | | | |
| `ggu` Strict Non-dictionary | ● | ● | ● | | | ● | | | | | | | | | | |
| `nam` Nickname | ● | ● | ● | | | ● | | | | | | | ● | | | |
| `mis` Mission | ● | ● | ● | ● | ● | ● | ● | ● | | | | | | | | |
| `ezm` Easy Mission | ● | ● | ● | | | | ● | | | | | | | | | |
| `k32` 3232 | | ● | | | | | | | | | | | | | | |
| `onl` Only Long | ● | | ● | ● | ● | | ● | ● | | | | | ● | ● | | |
| `ons` Only Short | ● | | ● | ● | ● | | ● | ● | | | | | ● | ● | | |
| `no2` No 2-letter | | | | | | | | | | | | | ● | ● | | |
| `wcw` Morse Code | ● | ● | ● | ● | ● | ● | ● | ● | ● | | | ● | ● | ● | | |
| `wpn` Phonetic | ● | ● | ● | ● | ● | ● | ● | ● | ● | | | ● | ● | ● | | |
| `hyt` Ko/En Keys | ● | ● | ● | ● | ● | ● | ● | ● | ● | | | ● | ● | ● | | |
| `muu` Muu | ● | ● | ● | | | ● | ● | | ● | | | ● | ● | | | |
| `prv` Proverb | | | | | | | | | | | | | | | ● | ● |
| `low` Long Word | | | | | | | | | | | | | | | ● | ● |
| `hrd` Hard Word | | | | | | | | | | | | | | | ● | |
| `sht` Short | | | | | | | | | | ● | ● | | | | | |
| `ulm` Infinite | | | | | | | | | | ● | ● | | | | | |
| `ijp` Topics | | | | | | | ● | ● | ● | ● | ● | | | | | |

The server ignores a rule that the mode does not have.

## 3. Which words are accepted

Without special rules, the Korean word chain modes and Hunminjeongeum accept these words:

- Nouns, pronouns, numerals, determiners, adverbs, interjections and dependent nouns. Verbs,
  adjectives, particles and endings are not accepted.
- Loanwords, dialect, old words and North Korean words.

The English modes accept dictionary words that consist only of the letters a to z.

The table shows what the rules change. A number is the [reason for the refusal](#7-why-a-word-was-refused).

| Word | No rule | `ext` | `ext` + `nni` | `loa` | `str` | `unk` | `ggu` | `nam` |
|------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Ordinary noun | ✅ | ✅ | 412 | ✅ | ✅ | ✅ | ✅ | ✅ |
| Loanword | ✅ | ✅ | 412 | 405 | ✅ | ✅ | ✅ | ✅ |
| Dialect, old or North Korean word; adverb, pronoun, … | ✅ | ✅ | 412 | ✅ | 406 | ✅ | ✅ | ✅ |
| Injeong word | 404 | ✅ | ✅ | 404 | 404 | ✅ | 404 | 404 |
| Not in the dictionary | 404 | 404 | 412 | 404 | 404 | ✅ | ✅ | 404 |
| Nickname of a user | 404 | 404 | 412 | 404 | 404 | ✅ | ✅ | ✅ |

Some modes are different:

- **SokSok** accepts every word in the dictionary, including verbs and injeong words.
- **Word battle** accepts injeong words without Flexible if they belong to the topic.
- **The initial quiz and the drawing quiz** never ask for dialect, old or North Korean words.

**Killer words.** Whether a word can be continued depends on Flexible, Native, Strict and Flex.
Only, because they change which words the next player could use. The answers are stored in
`kkutu_manner_ko` and `kkutu_manner_en`, except in games with Flex. Only.

## 4. Mission letters

The mission letter is shown on the left during the game. Each time it occurs in your word, the
word earns 50% more points. After that, a new letter comes up. An unused letter stays until the
end of the round.

| Modes | Letters |
|-------|---------|
| `KSH`, `KKT`, `KAP`, `KDA` | 가 나 다 라 마 바 사 아 자 차 카 타 파 하 |
| The same with Easy Mission | Half of the time from the list above, otherwise from 이 기 자 도 지 사 리 스 트 법 |
| `ESH`, `EKT`, `EDA` | a to z |
| `HUN` | One of the two given consonants with ㅏ: 가 or 마 for `ㄱㅁ` |

## 5. Input rules

These four rules change what you have to type. They do not apply to bots. The Korean modes with
these rules always combine single letters, even when none of the rules is on: `ㄱㅏㄴㅏ` becomes `가나`.

### Morse code (`wcw`)

Put a space between the letters. `/` and `|` also work, but they do not separate syllables.
Anything that is not Morse code is refused, or appears as chat in SokSok.

```text
- .. -- .                    → time
.-.. . ..-. .                → 가나
```

| Letter | Code | Letter | Code | Letter | Code | Letter | Code |
|:-:|---|:-:|---|:-:|---|:-:|---|
| a | `.-` | b | `-...` | c | `-.-.` | d | `-..` |
| e | `.` | f | `..-.` | g | `--.` | h | `....` |
| i | `..` | j | `.---` | k | `-.-` | l | `.-..` |
| m | `--` | n | `-.` | o | `---` | p | `.--.` |
| q | `--.-` | r | `.-.` | s | `...` | t | `-` |
| u | `..-` | v | `...-` | w | `.--` | x | `-..-` |
| y | `-.--` | z | `--..` | | | | |

| Letter | Code | Letter | Code | Letter | Code | Letter | Code |
|:-:|---|:-:|---|:-:|---|:-:|---|
| ㄱ | `.-..` | ㄴ | `..-.` | ㄷ | `-...` | ㄹ | `...-` |
| ㅁ | `--` | ㅂ | `.--` | ㅅ | `--.` | ㅇ | `-.-` |
| ㅈ | `.--.` | ㅊ | `-.-.` | ㅋ | `-..-` | ㅌ | `--..` |
| ㅍ | `---` | ㅎ | `.---` | ㅏ | `.` | ㅑ | `..` |
| ㅓ | `-` | ㅕ | `...` | ㅗ | `.-` | ㅛ | `-.` |
| ㅜ | `....` | ㅠ | `.-.` | ㅡ | `-..` | ㅣ | `..-` |
| ㅐ | `--.-` | ㅔ | `-.--` | | | | |

### Phonetic alphabet (`wpn`)

Put a space between the words. Upper and lower case do not matter. In Korean, `/` or `|`
separates syllables, which matters for tense consonants:

```text
tango india mike echo                                → time
기러기 아버지 기러기 기러기 아버지 잉어                  → 각강
기러기 아버지 / 기러기 기러기 아버지 잉어                → 가깡
```

| Letter | Word | Letter | Word | Letter | Word | Letter | Word |
|:-:|---|:-:|---|:-:|---|:-:|---|
| a | `alpha` | b | `bravo` | c | `charlie` | d | `delta` |
| e | `echo` | f | `foxtrot` | g | `golf` | h | `hotel` |
| i | `india` | j | `juliett` | k | `kilo` | l | `lima` |
| m | `mike` | n | `november` | o | `oscar` | p | `papa` |
| q | `quebec` | r | `romeo` | s | `sierra` | t | `tango` |
| u | `uniform` | v | `victor` | w | `whiskey` | x | `x-ray` |
| y | `yankee` | z | `zulu` | | | | |

The spelling matters: the in-game help shows "Alfa" and "Juliet", but only `alpha` and `juliett`
are accepted.

| Letter | Word | Letter | Word | Letter | Word | Letter | Word |
|:-:|---|:-:|---|:-:|---|:-:|---|
| ㄱ | `기러기` | ㄴ | `나포리` | ㄷ | `도라지` | ㄹ | `로오마` |
| ㅁ | `미나리` | ㅂ | `바가지` | ㅅ | `서울` | ㅇ | `잉어` |
| ㅈ | `지게` | ㅊ | `치마` | ㅋ | `키다리` | ㅌ | `통신` |
| ㅍ | `파고다` | ㅎ | `한강` | ㅏ | `아버지` | ㅑ | `야자수` |
| ㅓ | `어머니` | ㅕ | `연못` | ㅗ | `오징어` | ㅛ | `요지경` |
| ㅜ | `우편` | ㅠ | `유달산` | ㅡ | `은방울` | ㅣ | `이순신` |
| ㅐ | `앵무새` | ㅔ | `엑스레이` | | | | |

### Korean syllables in Morse code and Phonetic

- Compound letters are entered as their parts: ㄱㄱ for ㄲ, ㅗㅏ for ㅘ, ㅂㅅ for ㅄ.
- ㅒ and ㅖ have no code, so words such as 얘기 or 세계 cannot be entered.
- In Morse code, a tense consonant cannot follow a syllable without a final consonant: 아빠 becomes
  압바. In Phonetic, use `/`.
- The finals ㄲ and ㅆ only work in the word chain modes and SokSok. In `HUN`, `KDA`, `CSQ` and
  `KCW`, words such as 안팎 cannot be entered.

### Ko/En Keys (`hyt`)

Converts text that was typed in the wrong keyboard mode, using the standard two-set layout. Text
that is already in the right language is not changed.

| Modes | You type | Result |
|-------|----------|--------|
| Korean | `rksk` | 가나 |
| Korean, with Shift | `rkRk` | 가까 |
| English | `메ㅔㅣㄷ` | apple |

### Muu (`muu`)

Swaps `머` and `대` in your input. To enter 대리, type `머리`.

## 6. Combining rules

The room dialog does not prevent combinations that do not fit together. This is what happens:

| Combination | Result |
|-------------|--------|
| Easy Mission without Mission | No effect |
| Only Long + Only Short | Only Long counts |
| Morse Code + Phonetic | Only Morse code counts |
| Morse Code or Phonetic + Ko/En Keys + Muu | Applied in this order |
| Proverb + Long Word + Hard Word | The first one in this order counts |
| Infinite + Short | Infinite counts |
| Flex. Only without Flexible | No word is accepted, except nicknames with the Nickname rule. SokSok is not affected. |
| Non-dictionary + Manner | Killer words are allowed again. A word ending in a letter that the game has never seen is refused once. Enter it again. |
| Non-dictionary + Strict Non-dictionary | Non-dictionary counts |
| Non-dictionary + Strict or Native | Made-up words are allowed, but dictionary words must still follow Strict and Native |
| Non-dictionary + Flex. Only | Only injeong words are allowed |

- With Non-dictionary, the first word of a round can also be refused once for the same reason as
  with Manner.
- In the word battle, bots ignore Only Long and Only Short.

## 7. Why a word was refused

The code is the `code` of the `turnError` message.

| Code | Text on screen | Korean text | Reason |
|------|----------------|-------------|--------|
| 402 | No Killer Word on First Turn | 첫 턴 한방 금지 | A killer word as the first word of a round |
| 403 | Not Manner | 한방 단어 | A killer word with Manner |
| 404 | *(only the word)* | *(only the word)* | Not in the dictionary, or an injeong word without Flexible |
| 405 | Foreign Word | 외래어 | A loanword with Native |
| 406 | Strict! | 깐깐! | Not a standard noun, with Strict |
| 407 | Different Topic | 다른 주제 | In the dictionary, but not in the topic of the word battle |
| 409 | Already used | 이미 쓰인 단어 | Used before in this round |
| 410 | Long! | 단문사용! | Shorter than seven letters with Only Long |
| 411 | Short! | 장문사용! | Longer than five letters with Only Short |
| 412 | Flexible Only | 어인정만 | Not an injeong word, with Flex. Only |
| 413 | Low Effort | 성의 없음 | Mostly single letters or symbols, such as `가ㅋㅋㅋ`. With Strict Non-dictionary, anything but complete syllables. |
| 459 | Only Phonetic Allowed | 포네틱 비사용 | Not in the phonetic alphabet, with Phonetic |
| 488 | Only Morse Code Allowed | 모스부호 비사용 | Not Morse code, with Morse Code |

Input that cannot be an answer at all appears as chat. This applies to a word with the wrong
first letter or length in the word chain, for example, or a wrong guess in a quiz.

## 8. Adding a rule

The files to change are listed in
[`CLAUDE.md`](../CLAUDE.md#changing-things-that-span-several-files) under "Special option". If the
rule changes which words the next player can use, it also affects the search for killer words
(`getAuto` in `Game/games/classic.js`) and its cache.
