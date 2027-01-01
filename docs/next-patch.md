# For the next patch

Designed with the owner from 28 December 2026 to 1 January 2027, and not in the game yet. Everything here is the owner's or agreed to by them, unless it is marked **Claude's suggestion** (not agreed) or **Missing** (nobody has settled it). This is not an approved plan. The next patch still needs one.

The aim is a game the player can both win and lose.

## Winning: the Distress Beacon

A temporary way to get rescued. The owner knows waiting for it will be boring, and wants to make it better later.

- It stores up to 250 kWh. **Charged** means it has at least 100.
- The player can set it to charge, which moves 1 kWh at a time from the pod's power to the beacon.
- It must be Charged to send a signal, and Charged to receive one.
- **Claude's suggestion:** it charges 1 kWh per hour, each signal uses 100 kWh, and a reply comes 1 planet day after sending.
- **Missing:** what happens if the beacon isn't Charged when the reply comes, and where the player finds it in the room.

Why it needs more than the beacon: the damaged panel makes 5 kWh per planet day, and sending and receiving would use 200. So a win needs these too:

- **Panel repair. Claude's suggestion:** Damaged makes 0.25 kWh per hour of daylight, Patched 1, Fully repaired 2.
- **Repairs. Missing:** how they work, what they cost and what makes things break. The recycler and the Water Intake can also break.
- **New water. Missing:** where it comes from. There is no ice. A careful player lasts about 10 planet days on easy, 4.7 on medium, 2.3 on hard and 1.1 on brutal in 0.2.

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
- **Missing:** where more food comes from, and which activities are heavy work.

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
