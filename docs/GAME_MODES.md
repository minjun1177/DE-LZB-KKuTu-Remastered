# Game Modes

KKuTu has 16 game modes. This document explains how each one is played, how points
are counted, and what a host can set. The numbers are taken from the code, which
differs from the in-game help (`/help`) in a few places.

> 한국어 버전: [`GAME_MODES.ko.md`](./GAME_MODES.ko.md)
>
> See also: [Special rules](./SPECIAL_RULES.md) · [XP, ping and items](./REWARDS.md)

In the Korean modes, a "letter" is one syllable block such as `가`.

## 1. Modes at a glance

| No. | Code | Name on screen | Korean name | What you do | Order | Bots |
|:---:|------|----------------|-------------|-------------|-------|:----:|
| 3 | `KSH` | K. Shiritori | 한국어 끝말잇기 | Enter a word that starts with the last letter of the previous one | Turns | ✅ |
| 2 | `KKT` | K. KungKungTta | 한국어 쿵쿵따 | The same, but only with three-letter words | Turns | ✅ |
| 8 | `KAP` | K. Front-chain | 한국어 앞말잇기 | Enter a word that ends with the first letter of the previous one | Turns | ✅ |
| 1 | `ESH` | E. Shiritori | 영어 끝말잇기 | Continue an English word with its last letter | Turns | ✅ |
| 0 | `EKT` | E. KKuTu | 영어 끄투 | Continue an English word with its last two or three letters | Turns | ✅ |
| 9 | `HUN` | Hunminjeongeum | 훈민정음 | Enter a two-letter Korean word with the two given initial consonants | Turns | ✅ |
| 10 | `KDA` | K. Word Battle | 한국어 단어 대결 | Enter a Korean word that belongs to the given topic | Turns | ✅ |
| 11 | `EDA` | E. Word Battle | 영어 단어 대결 | The same, in English | Turns | ✅ |
| 4 | `CSQ` | Initial Quiz | 자음퀴즈 | Guess a word from its topic and initial consonants | At once | ✅ |
| 14 | `KDG` | K. Drawing Quiz | 한국어 그림 퀴즈 | One player draws a Korean word, the others guess it | At once | – |
| 15 | `EDG` | E. Drawing Quiz | 영어 그림 퀴즈 | The same, in English | At once | – |
| 5 | `KCW` | K. Crossword | 한국어 십자말풀이 | Solve Korean crosswords | At once | – |
| 12 | `KSS` | K. SokSok | 한국어 솎솎 | Build Korean words from scattered letters | At once | – |
| 13 | `ESS` | E. SokSok | 영어 솎솎 | The same, in English | At once | – |
| 6 | `KTY` | K. Typing Battle | 한국어 타자 대결 | Type the given Korean words as fast as you can | At once | – |
| 7 | `ETY` | E. Typing Battle | 영어 타자 대결 | The same, in English | At once | – |

**No.** is the value of `mode` in the messages between the browser and the server. It
follows the order of `RULE` in `const.js`, so that order must not change.

## 2. Setting up a room

| Setting | Values | Default |
|---------|--------|---------|
| Players | 2–8 | 8 |
| Rounds | 1–10 | 5 (typing battle: 3) |
| Round time | 10, 30, 60, 90, 120 or 150 seconds (crossword: 20, 60, 120, 180, 240 or 300) | 60 seconds (crossword: 120) |
| Title, password | Up to 20 characters each | `<nickname>'s Room`, no password |
| Special rules | See [SPECIAL_RULES.md](./SPECIAL_RULES.md) | None |
| Topics | See [Topics](#12-topics); only in `KDA`, `EDA`, `CSQ`, `KDG` and `EDG` | None |

- **Starting.** A game needs two participants. Bots count, spectators do not. Everyone
  except the host has to press Ready. If the host then waits for about 35 seconds, they
  are taken out of the room. The modes with topics also need at least one topic.
- **Changing settings.** Only the host can do this, and only between games. It cancels
  everyone's Ready. Switching to a mode without bots removes the bots.
- **Teams.** Players can join team A, B, C or D. When nobody plays solo, there must be at
  least two teams of the same size. When somebody does, a team can have only one member.
  Turns alternate between the teams, and the ranking uses the sum of each team's points.
- **Spectators.** Spectate in the waiting room lets you sit out the next game. A running
  game can only be watched. A room holds up to four people more than its player limit:
  after the game, those within the limit become players and the others have to leave.
- **Practice.** While waiting, you can play on your own: against one bot in the modes with
  bots, otherwise without an opponent. It does not count as a game played and gives
  [5% of the rewards](./REWARDS.md#1-after-a-game).
- **Leaving.** The others play on. In a turn-based game, the round ends if it was your
  turn. When only one player is left, the game ends and is scored. Whoever leaves gets
  nothing. If the host leaves, the next player becomes the host and all bots are removed.
- **Guests.** They can play every mode, but only on the first server, and nothing is saved.

### Settings code

The room dialog shows all settings except the title and the password as one line of
text. Paste such a code into the same field to load the settings.

```text
KDA-8P-5R-60S-MIS-EZM+LOL+30
```

| Part | Meaning |
|------|---------|
| `KDA` | Mode |
| `8P` | Players |
| `5R` | Rounds |
| `60S` | Round time in seconds, as shown in the dialog |
| `-MIS-EZM` | Codes of the [special rules](./SPECIAL_RULES.md#1-all-special-rules) |
| `+LOL+30` | Codes of the [topics](#12-topics) |

Upper and lower case do not matter. A code with a rule or topic that the mode does not
have is refused.

## 3. Turn-based games

These rules apply to the word chain modes, Hunminjeongeum and the word battle.

1. The order of the players is random. A round starts after a short countdown.
2. On your turn, enter a word that fits. A refused word only costs time, so you can try
   again. A word can be used once per round.
3. If your time runs out, you lose points and the round is over. The screen shows a word
   that would have been possible. After a short break, you start the next round.
4. After the last round, the player with the most points wins.

### Time

Your time limit depends on how much of the round time is left. Only the time that players
need to answer is taken from the round time.

| Round time left (s) | 95+ | 81–95 | 68–81 | 56–68 | 45–56 | 35–45 | 26–35 | 18–26 | 11–18 | 5–11 | under 5 |
|---------------------|----:|------:|------:|------:|------:|------:|------:|------:|------:|-----:|--------:|
| Time per turn (s) | 15.0 | 13.6 | 12.2 | 10.8 | 9.4 | 8.0 | 6.6 | 5.2 | 3.8 | 2.4 | 1.0 |

The round time left is also capped at `150 − 1.5 × (words so far in the round)` seconds, but
never below 10. A long chain therefore speeds up even when everyone answers at once.

### Points

```text
points = 2 × ((5 + 7 × letters)^0.74 + 0.88 × words so far in the round)
           × (0.5 + 0.5 × share of the turn time left)
```

Long words, long chains and quick answers pay off. An answer at the last moment is worth
half of an instant one. Examples for instant answers:

| Letters | First word | After 10 words | After 30 words | After 50 words |
|--------:|-----------:|---------------:|---------------:|---------------:|
| 2 | 18 | 35 | 70 | 106 |
| 3 | 22 | 40 | 75 | 110 |
| 5 | 31 | 48 | 83 | 119 |
| 7 | 38 | 56 | 91 | 126 |
| 10 | 49 | 66 | 102 | 137 |

- **Mission** adds 50% for each [mission letter](./SPECIAL_RULES.md#4-mission-letters) in the word.
- **Repeated words.** In the word chain modes, a word from an earlier round of the same
  game is worth `15 ÷ (15 + times already used)` of its points.
- **Running out of time** costs `10 + 2.1 × words so far in the round + 15% of your score`,
  but never more than your whole score.

In the word chain modes, a player who misses three turns in a row is taken out of the
room. The count starts again as soon as anyone enters a correct word.

## 4. Word chain: `KSH`, `KKT`, `KAP`, `ESH`, `EKT`

| | `KSH` | `KKT` | `KAP` | `ESH` | `EKT` |
|---|---|---|---|---|---|
| Your word must | start with the last letter | start with the last letter | end with the first letter | start with the last letter | start with the last three or the last two letters |
| Length | 2 or more | exactly 3 | 2 or more | 2 or more | 4 or more; first word of a round 2 or more |
| Example | 그**물** → **물**레방**아** → **아**저씨 | 강아**지** → **지**렁**이** → **이**발소 | **고**구마 → **이**실직**고** → 맏**이** | appl**e** → **e**lephan**t** → **t**ime | ap**ple** → **ple**a**se** → **se**cret |
| Initial sound law | Yes | Yes | Yes | – | – |

- **Start letters.** The letters of a random word start the rounds one after another. If no
  suitable word is found, the rounds start with `가나다라마바사아자차` or `abcdefghij`.
  `KAP` always starts with `가나다라마바사아자차`, because its search pattern cannot match any word.
- **Killer words** (한방 단어) are words that no other word can follow. They are never
  allowed as the first word of a round. With the [Manner](./SPECIAL_RULES.md#1-all-special-rules)
  rule they are not allowed at all. In `ESH`, only words of four or more letters count as a
  possible answer.
- **`EKT` after a two-letter word:** the next player only gets its last letter.

### Initial sound law (두음 법칙)

In the Korean word chain modes, both the original and the changed letter are accepted. The
final consonant stays the same (력 → 역).

| Change | Before the vowels | Examples |
|--------|-------------------|----------|
| ㄹ → ㄴ | ㅏ ㅐ ㅗ ㅚ ㅜ ㅡ | 라 → 나, 로 → 노, 뢰 → 뇌, 르 → 느 |
| ㄹ → ㅇ | ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ | 려 → 여, 례 → 예, 류 → 유, 리 → 이 |
| ㄴ → ㅇ | ㅕ ㅛ ㅠ ㅣ | 녀 → 여, 뇨 → 요, 뉴 → 유, 니 → 이 |

## 5. Hunminjeongeum: `HUN`

- Each round shows two initial consonants, for example `ㄱㅁ`. Enter a two-letter word with
  exactly these initials: 고무, 광명, 기마.
- The consonants come from ㄱ ㄴ ㄷ ㅁ ㅂ ㅅ ㅇ ㅈ ㅊ ㅌ ㅍ ㅎ. A pair does not come up twice in a game.
- Everything else works as described in [Turn-based games](#3-turn-based-games).

## 6. Word battle: `KDA`, `EDA`

- Each round shows one of the chosen topics at random. The same topic can come up again.
- Enter any dictionary word that belongs to the topic. The previous word does not matter.
- Everything else works as described in [Turn-based games](#3-turn-based-games).

## 7. Initial quiz: `CSQ`

- Each round shows a topic and a word in which only one letter is open, for example
  `집ㅈㅎㄹ`. Everyone guesses at the same time. Wrong answers appear as chat.
- **Hints.** After one third of the time, the meaning is shown with the answer replaced by
  ★. After two thirds, about half of the letters are opened. A meaning of 20 characters or
  less is replaced by a half-opened word.
- **First correct answer.** All hints are shown, and at most 10 seconds remain.
- Enter `gg` or `ㅈㅈ` to give up the round.
- The round ends when time is up or everyone has answered or given up. A word is never
  asked twice in a game. If a topic has no words left, the game ends early.

```text
points = 6 × (people − correct answers before yours + 3)^1.4
           × (0.5 + 0.5 × share of the round time left) × topic bonus

topic bonus = 0.3 × ln(0.6 × chosen topics + 1)
```

Choosing more topics gives more points: the bonus is 0.14 for one topic, 0.58 for 10, and
1.15 for all 76. With four people and 10 topics, instant answers are worth 53, 43, 33 and
24 points.

## 8. Drawing quiz: `KDG`, `EDG`

- One player, the painter, sees the word and draws it. The others guess. The painter is
  random in the first round. After that, it is the first player who answered correctly in the
  previous round, or a random one if nobody did.
- The painter gets no points for the round. If they type the answer, it is not sent.
- The tools are a pen of width 1–15, nine colours and a colour picker, and a button that
  clears the canvas. The game cannot be played properly on mobile devices.
- **Hints.** The topic after 20% of the time, about half of the letters after 40%, the
  meaning after 60%, and about half of the letters again after 80%.
- The first correct answer, giving up, and the end of a round work as in the
  [initial quiz](#7-initial-quiz-csq). The formula is the same, but with 60 instead of 6.
- In practice, the painter is sometimes the bot, which does not draw.

| Word length | Default | [Short](./SPECIAL_RULES.md#1-all-special-rules) (`sht`) | [Infinite](./SPECIAL_RULES.md#1-all-special-rules) (`ulm`) |
|-------------|---------|-------|----------|
| `KDG` | 2–10 letters | 2–4 letters | 2 or more |
| `EDG` | 4–16 letters | 2–8 letters | 2 or more |

## 9. Crossword: `KCW`

- The number of rounds is the number of boards (8×8). All boards are open from the start.
  Click a round number (① ② …) to switch between them.
- There is only one timer. It covers all boards together.
- Click a bar, read the meaning, and enter the word. A correct word is worth 10 points per
  letter, regardless of time. A wrong one costs nothing.
- If your word completes a crossing word, you get the points for that word as well.
- The game ends when all words are solved or time is up.

## 10. SokSok: `KSS`, `ESS`

- Each round has a new board of scattered letters: 64 in Korean, 100 in English. Some
  cells can be empty.
- Enter any dictionary word that you can build from the letters on the board. It does not
  have to be one of the words the board was made from. Whoever is first gets the points,
  and the letters disappear.
- A word needs at least two letters, or three with [No 2-letter](./SPECIAL_RULES.md#1-all-special-rules).
- The round only ends when time is up.

| Letters | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 |
|---------|--:|--:|--:|--:|--:|--:|--:|--:|
| Points, `(letters − 1)^1.6 × 8` | 8 | 24 | 46 | 74 | 105 | 141 | 180 | 269 |

## 11. Typing battle: `KTY`, `ETY`

- Everyone gets the same list of 200 words per round. After the last word it starts again.
- Send each word with Enter or the space bar. With the Proverb rule, only Enter works.
- A wrong word gives no points, and the next word comes up anyway.
- **Points** are the number of keystrokes: one per letter in English. A Korean letter has two,
  or three with a final consonant. Compound vowels (ㅘ ㅙ ㅚ ㅝ ㅞ ㅟ ㅢ) and double finals
  (ㄳ ㄵ ㄶ ㄺ ㄻ ㄼ ㄽ ㄾ ㄿ ㅀ ㅄ) add one each.
- **Speed** is shown after each round. It does not affect the ranking.
  `(keystrokes + words sent − wrong words) ÷ seconds × 60`
- The next round starts after 10 seconds.

| Words | Default | Long Word (`low`) | Hard Word (`hrd`) | Proverb (`prv`) |
|-------|---------|-------------------|-------------------|-----------------|
| `KTY` | 2–5 letters | 6–12 letters | 4 random syllables | Korean proverbs |
| `ETY` | 2–5 letters | 6–12 letters | – | English proverbs |

## 12. Topics

The word battle, the initial quiz and the drawing quiz pick their words from the topics the
host has chosen. The game does not start without one (error 413).

There are two kinds: subjects from the dictionary, and *injeong* groups (어인정), which hold
extra words such as names from games and series. The injeong words are also what the
[Flexible](./SPECIAL_RULES.md#3-which-words-are-accepted) rule allows. All topics below can be
chosen, except `OIJ`, which only works with Flexible.

**Korean subjects (24)**

| Code | Topic | Code | Topic | Code | Topic | Code | Topic |
|------|-------|------|-------|------|-------|------|-------|
| `30` | Economy | `150` | Literature | `240` | Math | `420` | Geography |
| `40` | Relic | `160` | Physics | `270` | Plant | `430` | Place |
| `60` | Industry | `170` | Art | `310` | Language | `450` | Astronomy |
| `80` | Education | `190` | Animal | `320` | History | `490` | Computer |
| `90` | Transport | `220` | Society | `350` | Sports | `530` | Chemistry |
| `140` | Agriculture | `230` | Biology | `360` | Music | `1001` | Countries & Capitals |

**Korean injeong groups (53)**

| Code | Topic | Code | Topic | Code | Topic |
|------|-------|------|-------|------|-------|
| `BMK` | Be'KKuTu'K | `HYK` | Hyouka | `MOB` | Mobile Games |
| `BUS` | Bus Stops | `IMS` | THE iDOLM@STER | `MRN` | Magical Girl Lyrical Nanoha |
| `CYP` | Cyphers | `JAN` | Manga/Anime | `NEX` | Online Games |
| `DGM` | Digimon | `JLN` | Light Novels | `NSK` | Nisekoi |
| `DOT` | Dota 2 | `KGR` | Kagerou Project | `OIJ` | Neologisms |
| `DRR` | Durarara!! | `KMV` | Movies | `OIM` | Oreimo |
| `ELW` | Elsword | `KOT` | Korean Railway Stations | `OVW` | Overwatch |
| `ESB` | Ensemble Stars! | `KPO` | Celebrities | `POK` | Pokémon |
| `GBD` | Corporation/Brand | `KRR` | Sgt. Frog | `RAG` | Ramen/Snacks |
| `GSI` | Genshin Impacts | `KTV` | Korean TV Shows | `RMJ` | Riichi Mahjong |
| `HAI` | Haikyu!! | `LOL` | League of Legends | `SCO` | School |
| `HDC` | Kantai Collection | `LVL` | Love Live! | `SSH` | Novels/Poems/Plays |
| `HGS` | Korea Transportation Facilities | `MAN` | Media | `STA` | StarCraft |
| `HHG` | Administrative districts of Korea | `MAP` | MapleStory | `UNU` | UNESCO World Heritage Site |
| `HOS` | Heroes of the Storm | `MCJ` | Minecraft | `VOC` | VOCALOID |
| `HRH` | Suzumiya Haruhi | `MKK` | Mekakucity Actors | `YRY` | YuruYuri |
| `HRP` | Harry Potter | `MMM` | Puella Magi Madoka Magica | `ZEL` | The Legend of Zelda |
| `HSS` | Hearthstone | `MNG` | Monogatari Series | | |

**English topics (9).** `LOL` is an injeong group, the others are subjects.

| Code | Topic | Code | Topic | Code | Topic |
|------|-------|------|-------|------|-------|
| `LOL` | League of Legends | `e12` | Emotion | `e18` | Person |
| `e05` | Animal | `e13` | Food | `e20` | Plant |
| `e08` | Body | `e15` | Place | `e43` | Weather |

The `/search` page of the web server lists the words of each Korean injeong group.

## 13. Bots

The host adds bots with Invite → Add AI and sets their level and team in the bot's profile.
A new bot is on level Normal. Bots work in the turn-based modes and the initial quiz.

| Level | Reaction time | Time per letter | Longest word (word chain) | Least use of a word (`HUN` / `KDA`, `EDA`) | Quiz: knows the answer | Quiz: time per letter |
|-------|-----:|-----:|-----:|:-----:|-----:|-----:|
| Beginner | 1.2 s | 1.25 s | 3 letters | 8 / 4 | 10% | 2.0 s |
| Novice | 0.8 s | 0.75 s | 4 letters | 4 / 2 | 30% | 1.2 s |
| Normal | 0.4 s | 0.5 s | 9 letters | 2 / 1 | 50% | 0.8 s |
| Expert | 0.2 s | 0.25 s | No limit | 1 / 0 | 70% | 0.3 s |
| Cheater | 0 s | 0 s | No limit | 0 / 0 | 99% | 0 s |

- Bots prefer the words that people have used most (the `hit` column of the word tables). The
  first three levels need longer for rare words. If even the most used word is below the
  "least use" value, the bot gives up the turn.
- **Expert and Cheater** attack in the word chain modes: they look for long words, or for the
  word whose last letter leaves the next player the fewest answers.
- **In the quiz**, a bot tries at the start, again after one third of the time, and once more
  when someone else has answered first.
- A bot without a word says `가... T.T` and runs out of time. With the Non-dictionary rule, it
  makes up a word instead, unless Manner or Flex. Only is also on.

## 14. What the modes need in the database

| Modes | Requirement |
|-------|-------------|
| `KCW` | Boards in `kkutu_cw_ko`, made with [`cw_maker.js`](../Server/README.md). With fewer boards than rounds, the game has fewer boards. |
| `KSS`, `ESS`, `KTY`, `ETY` | Words with a `hit` of at least 1. `hit` goes up when a person uses the word in a word chain or word battle game. The Proverb and Hard Word rules do not need this. |
| `KDA`, `EDA`, `CSQ`, `KDG`, `EDG` | Words with the code of the topic in `theme` |
| `CSQ`, `KDG`, `EDG` | Meanings in `mean`, for the hints |
| `KSH`, `KKT`, `KAP`, `ESH`, `EKT` | The `kkutu_manner_*` cache of killer words. Rebuild it with `manner_maker.js` after bulk changes to the words. |

## 15. Where the rules are in the code

Paths are relative to `Server/lib`.

| What | File |
|------|------|
| Modes, their special rules, topics, base points and penalty | `const.js` |
| Rules of a mode on the server | `Game/games/classic.js`, `hunmin.js`, `daneo.js`, `jaqwi.js`, `drawing.js`, `crossword.js`, `sock.js`, `typing.js` |
| Rooms, teams, time per turn, rewards | `Game/kkutu.js` |
| Rules of a mode in the browser | `Web/lib/kkutu/rule_*.js` |
| Settings code | `Web/lib/kkutu/room_code.js` |
| Names and explanations on screen | `Web/lang/ko_KR.json`, `Web/lang/en_US.json` |
| In-game help (Korean only) | `Web/views/help.pug` |

To add or change a mode, see
[Adding / changing a mode](./ARCHITECTURE.md#adding--changing-a-mode).

## 16. Known issues

- **Spectators who stay.** After a game, only every second spectator above the player limit
  is sent out. The others keep the host from starting again (error 412) until they leave or
  press Spectate. `roundEnd` in `Game/kkutu.js` removes players from the list while it loops
  over it.
- **Initial quiz with many bots.** If at least *people + 4* players have answered before you,
  your score becomes invalid (`NaN`), and nobody gets XP or ping for the game. One person with
  five bots is enough. `getScore` in `Game/games/jaqwi.js` raises a negative number to a power.
- **Empty proverb.** `data/proverbs.txt` has an empty line at the end of the Korean part. About one
  round in six of `KTY` with Proverb therefore has an empty prompt. Any input skips it and
  counts as a wrong word.
