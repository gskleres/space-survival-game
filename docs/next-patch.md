# For the next patch

Designed with the owner from 28 December 2026 to 1 January 2027, and not in the game yet. Everything here is the owner's or agreed to by them, unless it is marked **Claude's suggestion** (not agreed) or **Missing** (nobody has settled it). This is not an approved plan. The next patch still needs one.

## First: make the game make sense

This comes before any new systems. In the 0.3 playtest the owner had no idea what they were doing, and reached neither a win nor a loss. They want to go "from ground zero in the next patch trying to make sense of it". 0.4 put every action in one list, with what each one needs. The rest of this is still open.

- **Missing:** where the player first gets lost, and how the game should show what to do.
- **Claude's suggestion:** the Pod AI always shows the current goal in one short line on the main screen, such as "Find 10 scrap to patch the solar panel. You have 3." Tapping it opens the right screen.

## Left over from 0.3

0.3 made the game winnable, so the Distress Beacon, panel repairs and new water moved to `design.md`. Food, calorie reserves and exhaustion were left out of it, and come after the game makes sense.

- **Food from drones:** the owner's first idea for drones also had food as spoils: 10,000, 5,000 or 1,000 calories for a critical, moderate or minor success.
- **Game length:** as more gets added, turn `game_length` in `rules.csv` up from 0.2 towards 1, the owner's full length.
- **Missing:** how the recycler and the Water Intake break, and what repairing them takes.

## Food

Eating feeds two numbers: satiety (short-term hunger) and calorie reserves (the body's long-term fuel).

| | Easy | Medium | Hard | Brutal |
|---|---|---|---|---|
| Food in the pod (calories), fine for now | 40,000 | 20,000 | 10,000 | 5,000 |
| Calorie reserves | 100,000 | 90,000 | 80,000 | 70,000 |

The owner is comfortable with food not being a real threat yet, and doesn't want brutal to start Gaunt.

### Satiety

- Capped at 600, and falls 1 per minute, awake or asleep. It can go negative.
- Eating raises it by the calories eaten. If it's negative, eating first resets it to 0.
- Food only comes in units of a minimum number of calories. **Claude's suggestion:** 100, and a unit is always eaten whole.
- The player wakes at -118, as if they last ate when the ejection began.
- It changes how long waking activities take:

| Label | From | Activity time |
|---|---|---|
| Full Stomach | 400 | -10% |
| (no label) | 100 | |
| Peckish | 0 | (a warning) |
| Hungry | -600 | +10% |
| Very Hungry | -1,800 | +25% |
| Ravenous | -4,200 | +50% |
| Ravenous Fading | -4,440 | +50% |
| Very Hungry Fading | -4,560 | +25% |
| Hungry Fading | -4,620 | +10% |
| Fasting | below -4,620 | |

Fasting is a hidden strategy. Hunger fades 10 times faster than it came, but calories still burn. Electrolytes are unlimited for now.

### Calorie reserves

At 0, the player dies. Heavy activity burns them faster.

| Label | From | Exhaustion effects and heavy work time |
|---|---|---|
| Stocky | 160,000 | |
| Healthy | 100,000 | |
| Lean | 80,000 | |
| Underweight | 60,000 | +10% |
| Gaunt | 40,000 | +25% |
| Emaciated | 20,000 | +50% |
| Skeletal | 1 | +100% |

- **Claude's suggestion:** each label starts at its number "or more". The owner wrote "more than".
- **Claude's suggestion:** 1 calorie per minute asleep, 2 for light activity, 6 for heavy work, with every activity tagged Sleep, Light or Heavy. Each calorie eaten adds 1 to reserves, even when satiety is full.
- During heavy work, the time penalties from satiety and reserves add together: +25% and +10% make +35%.
- **Missing:** which activities are heavy work.

## Exhaustion

A count that works like thirst, with no maximum and no collapse. The player wakes at 0. The owner agreed to the idea; these numbers are the starting point:

- Light activity +1 per minute, heavy work +3, sleep -4, never below 0.

| Label | From | Activity time |
|---|---|---|
| Well Rested | 0 | |
| (no label) | 360 | |
| Tired | 720 | (a warning) |
| Very Tired | 1,440 | +10% |
| Exhausted | 2,160 | +25% |
| Severely Exhausted | 2,880 | +50% |
| Critically Exhausted | 3,600 | +100% |

- Thirst makes it rise faster: Very Thirsty +10%, Dehydrated +25%, Severely Dehydrated +50%, Critically Dehydrated +100%. Low reserves do too, as in the table above.
- **Claude's suggestion:** those two add together.

## Later

- Pod climate changing how much the player needs to drink
- Musculature. Claude suggested leaving it until after the prototype.
