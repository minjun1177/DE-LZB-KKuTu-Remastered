# XP, Ping and Items

This document explains what players earn: XP and ping after a game, levels, the daily buff,
the effects of items, and word pieces. Ping is the in-game currency.

> 한국어 버전: [`REWARDS.ko.md`](./REWARDS.ko.md)
>
> See also: [Game modes](./GAME_MODES.md) · [Special rules](./SPECIAL_RULES.md)

## 1. After a game

```text
XP   = points × mode factor × rank factor × share factor
ping = 1 + XP × 0.01

rank factor  = 0.77 + 0.05 × (people − rank + 1)²
share factor = 1.25 ÷ (1 + 1.25 × share²)      share = your points ÷ points of all people
```

| Mode | Factor | Mode | Factor | Mode | Factor | Mode | Factor |
|------|-------:|------|-------:|------|-------:|------|-------:|
| `KKT` | 1.42 | `KAP` | 0.80 | `KDG` | 0.57 | `KSS` | 0.50 |
| `EKT` | 1.40 | `EDA` | 0.65 | `EDG` | 0.57 | `CSQ` | 0.40 |
| `KCW` | 1.00 | `KDA` | 0.57 | `KSH` | 0.55 | `ETY` | 0.37 |
| `ESH` | 0.50 | `HUN` | 0.50 | `KTY` | 0.30 | `ESS` | 0.22 |

- **People** are the players without bots. More people and a better rank mean a higher rank
  factor: 0.97 for the winner of two, 1.57 of four, and 3.97 of eight.
- The **share factor** lowers the reward for a one-sided win: 1.16 when you scored a quarter of
  all points, 0.95 for half, and 0.56 for all of them.
- With only one person, in practice or against bots alone, XP and ping are 5% of the result.
- In a team game, the rank comes from the team's total. Your points are divided by the number of
  team members.
- Guests do not keep anything, and whoever leaves early gets nothing.

Example: two people score 1,000 points each in `KSH`. The winner gets 508 XP and 6 ping, before
the buff and item effects.

## 2. Levels

There are 360 levels. The XP to get from level `L` to the next one is:

```text
(120 + 60 × ⌊L ÷ 5⌋ + 120 × ⌊L² ÷ 225⌋ + 180 × ⌊L² ÷ 2025⌋)
  × 1.3 if L is a multiple of 5, × 1.4 if of 15, × 1.5 if of 45 (all that apply)
```

| Level | 2 | 10 | 20 | 30 | 50 | 100 | 200 | 300 | 360 |
|-------|--:|---:|---:|---:|---:|----:|----:|----:|----:|
| Total XP | 120 | 1,434 | 5,150 | 12,032 | 45,175 | 292,217 | 2,096,084 | 6,770,923 | 11,527,415 |

The in-game help (`/help`) lists all levels.

## 3. Daily buff (오끄감)

- For every 10 minutes that you play with at least one other person on a day, you get one stack.
- Each stack adds 5% to the XP and ping of games with other people, up to 18 stacks (+90%).
- A new stack counts from the next game. All stacks are gone on the next day, by the clock of the
  server.

**Known issue:** the limit of 18 is not checked when you enter a room. Someone who has played for
four hours therefore gets 24 stacks (+120%). `refresh` in `Game/kkutu.js` counts the play time of the
day again without the limit.

## 4. Items

Players buy items in the shop with ping. Selling one gives back 20% of its price. Some items
have an effect while they are worn:

| Key in `options` | Name on screen | Effect |
|------------------|----------------|--------|
| `gEXP` | XP Gain | Adds this share of the XP from the game |
| `gMNY` | Ping Gain | Adds this share of the ping from the game |
| `hEXP` | Bonus XP per min | Adds this much XP for each minute of the game |
| `hMNY` | Bonus Ping per min | Adds this much ping for each minute of the game |

**Enhancing.** You can enhance an item that has an effect and is not worn. A try costs 160 ping and
succeeds with a chance of 6%. One random effect of the item then grows for your account, by 20
percentage points for a gain effect or by 150 for an effect per minute. A failed try only costs the
ping.

## 5. Word pieces

Whenever your word is accepted, you may get a piece with one of its letters. You receive the pieces
at the end of the game, if at least two people have played.

| Modes | Chance per word |
|-------|----------------:|
| Crossword | 4.8% |
| SokSok | 4.4% |
| Word chain, Hunminjeongeum, word battle | 4.0% |
| Initial quiz, drawing quiz | 3.6% |
| Typing battle | 2.0% |

There are three grades: normal (`$WPC`), advanced (`$WPB`) and rare (`$WPA`). Games only give normal
pieces.

### Letter Lab

In the Letter Lab, up to six pieces that spell a dictionary word are turned into rewards. Three
pieces that do not form a word become one normal piece instead. The cost and the rewards depend on
the number of letters and on the grade sum, where a normal piece counts 1, an advanced one 2, and a
rare one 3.

| Grade sum `G` | Cost in ping |
|---------------|-------------:|
| Under 5 | 20 × `G` |
| 5–9 | 30 × `G` |
| 10–18 | 50 × `G` |
| Three pieces without a word | 4 × `G` |

| Reward | Chance | What it does |
|--------|--------|--------------|
| Encyclopedia page (`dictPage`) | Always, 0.6 per letter (rounded) | Gives √(1 + 2 × your XP) XP when used |
| Common badge box (`boxB4`) | `G` ÷ 7 | One of three common badges for 7 days |
| Uncommon badge box (`boxB3`) | `G` ÷ 15, from `G` = 5 | One of three uncommon badges for 7 days |
| Rare badge box (`boxB2`) | `G` ÷ 30, from `G` = 10 | One of two rare badges for 7 days |
| Word pieces | See below | A random letter of the word |

A badge you already own lasts seven days longer. The word pieces depend on the value `w`:

```text
w = letters ÷ 36   + G ÷ 20 from G = 5   + G ÷ 10 from G = 10

normal:   w pieces on average, from w = 0.05
advanced: w ÷ 2 pieces on average, from w = 0.35
rare:     one piece with a chance of w ÷ 3, from w = 0.5
```

## 6. Where to find it in the code

Paths are relative to `Server/lib`.

| What | File |
|------|------|
| XP and ping after a game | `getRewards` and `roundEnd` in `Game/kkutu.js` |
| Buff and item effects | `onOKG` and `applyEquipOptions` in `Game/kkutu.js` |
| Chance of a word piece | `invokeWordPiece` in `Game/kkutu.js`, called by each file in `Game/games/` |
| Shop, enhancing, Letter Lab | `Web/routes/major.js` |
| Using pages and boxes | `Web/routes/consume.js` |
| Levels | `getRequiredScore` in `Web/lib/kkutu/body.js` and `Web/views/help.pug` |

Both the web server and the game server change the same account. How they avoid overwriting each
other is described under "Saving progress" in [`CLAUDE.md`](../CLAUDE.md#architecture).
