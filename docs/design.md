# Design so far

Treat everything here as the owner's working idea unless it is marked **Decided**, **Claude's placeholder** or **Claude's suggestion**. Only the owner can make something Decided. Last updated 1 January 2027.

- `next-patch.md`: everything designed for the patch after 0.2, and what it still needs from the owner.
- `complex-air.md`: the detailed air system, set aside for a later, more complex version.

## The game

- Space exploration, roguelike survival and RPG with some horror. It will likely lean away from horror a bit and more into roguelike survival.
- Survival is all that matters.
- 100% turn-based. The clock never moves without player input, and time pauses after every action resolves, even in tense situations. The player chooses actions from options. Choices affect their resources and can lock or unlock later opportunities.
- Realistic but obviously, deliberately pixelated. Medium pixel size.
- Plays on phone and computer.
- Oregon Trail is a touchstone: guess what you'll need and adapt along the way.
- Resource math should be simple to understand but hard to do in your head. That creates uncertainty and raises the skill ceiling.
- The player should be able to push their character on purpose, knowing the penalties. Avoid random penalties.

## Story

- Space Station Medusa V is an industrial mining station, big enough for about 100 people and millions of tons of ore, with docks for cargo ships. A catastrophic failure sends it crashing onto its planet. The player doesn't know how it happened.
- The player reaches Escape Pod 23, a tiny reinforced yellow capsule, very efficient with storage but barely big enough for 4 people. It was only meant to last a few days until rescue.
- The planet has jagged gray rocks and a sickly purple dusty haze, lit by a burning sun. Going outside means instant death.
- The player is never shown, only implied. The one exception is a vague, blurry shape in the closed Sleep Pod.
- The pod can move around. How is undecided.
- The player is Worker 232. The pod has an AI, the Pod AI, with a dry sense of humor.

## Five paths to victory (**Decided**)

The owner can still change them.

1. Get rescued back into space.
2. Find a working spaceship in the wreckage of Medusa V. This could involve clearing many different obstacles.
3. Build your own spaceship.
4. Secure a long-term stasis pod in a stable state. The one in the escape pod can't last long enough.
5. Learn to live on the planet.

Finding other escape pods isn't a victory. It's a series of actions and opportunities that help make the five possible.

An earlier idea, that every run starts with finding a flyable ship, was dropped. The player might still move to something like a better pod, but the interface stays the same so they gain mastery over it.

## Difficulty

Easy should absolutely be easy. The player should not struggle.

| | Easy | Medium | Hard | Brutal |
|---|---|---|---|---|
| Oxygen (L) | 800 | 700 | 600 | 500 |
| Recycler efficiency | 90% | 70% | 50% | 30% |
| Water (L) | 48 | 24 | 12 | 6 |
| Power (kWh) | 100 | 50 | 25 | 12 |

Starting food and calorie reserves are in `next-patch.md`. An older idea is that the pod is more damaged and more random items are lost on harder levels.

## Rules in the game

The numbers are in `game/data/rules.csv`, `difficulty.csv`, `thirst.csv` and `stats.csv`.

### Time and sleep

- The clock shows DD:HH:MM and follows the planet's 40-hour day. It starts at 01:11:58: the ejection and crash landing took 22 minutes, then the player was unconscious for 11.6 hours.
- The player always chooses how much to sleep. The owner pictures two 7-hour sleeps per planet day, one in each 20-hour window.
- Rest passes time while awake. The player chooses how long.
- **Claude's placeholder:** drinking, adding water and flipping the recycler switch take 1 minute each. Sleeping and resting can be set to the minute, up to 40 hours at a time.
- Nothing wakes the player early. Whether anything should is undecided.

### Opening

1. The Sleep Pod starts closed. The player can click anything for info, but there are no actions.
2. Clicking the Sleep Pod wakes them and shows the Pod AI's message. A tap anywhere on it, or on the animated arrow, continues. It also goes in the log.

### Oxygen: the O2 Replenisher

- Awake, the player uses 1 L every 2 minutes. Asleep, 1 L every 4 minutes.
- **Recycler:** has an on/off switch. While on, it uses power and puts back a share of the oxygen used, set by difficulty. While off or without power, oxygen drains at the full rate.
- **Water Intake:** the only way to refill. 2 mL of water makes 1 L of oxygen, so 0.1 L makes 50 L. The crash made it inefficient.
- Fractions are tracked but not shown or usable. The player dies 3 minutes after the display reaches 0.
- **Claude's placeholder:** it holds up to 999 L.
- Both parts can break and need repairs. That isn't in the game yet, because repairs aren't designed.

### Water and thirst

- Water is a tank, shown to a tenth of a liter. Drinking is always the player's choice, in steps of 0.1 L.
- Thirst rises 1 per minute, awake or asleep. Each 0.1 L lowers it by 48, never below 0, and the excess is lost. Staying even takes 3 L per 24 hours.
- The player sees only a label: Well Hydrated from 0, no label from 360, Thirsty from 720, Very Thirsty from 1,440, Dehydrated from 2,160, Severely Dehydrated from 2,880, Critically Dehydrated from 3,600. Death is at 4,320, which is 72 hours.
- The player wakes at 718, as if they last drank when the ejection began at 01:00:00.
- There is no ice. Where new water comes from is left for later.

### Power

- Measured in kWh. The recycler uses 1 kWh per 100 L of oxygen used, the same on every difficulty.
- A solar panel, damaged in the crash, makes 0.25 kWh per hour of daylight. There are 20 hours of daylight.
- **Claude's placeholder:** daylight runs from hour 10 to hour 30. The monitor always shows the sun.
- The owner turned down lights, heating, the Sleep Pod and the Water Intake as things that use power.

### Losing

- Running out of oxygen, or 72 hours without water. Going outside means instant death, but the player can't yet.
- The Game Over screen shows the cause and how long the player survived. Its text is temporary.

### Dropped

- Energy, and the chance of passing out when exhaustion is higher than energy.
- Days that begin when the player wakes. The 40-hour clock replaced them.
- Death after 3 months without food. Calorie reserves reaching 0 will replace it.

### Not revisited since

- Health falls from too little food or water, and from wounds. First aid has no rules.
- Fuel and hull stability have no rules.

## Cutscenes

Still images that may move in a direction, optionally in parallax layers, with text. The first idea was that the player presses a button to advance; the intro advances by itself.

### The intro

1. The view travels down to the burning station above the purple planet. "A catastrophic failure sends Space Station Medusa V plummeting to its planet."
2. From inside the yellow pod, through its window: workers run for pods, are trapped under rubble or lie unconscious, with no wounds, gore or blood. "You barely reach your escape pod." The hatch closes: "The others were not so lucky..."
3. The view pans from the wreck to the pod. "The planet does not support human life." When the camera stops: "You must survive and find a way to escape."

- Whole lines fade in over 0.4 seconds, one every 0.5 seconds. Finished scenes stay up for about 5 seconds, then fade to black.
- A tap or click during a scene plays it 10 times faster until it ends. The next scene starts at normal speed. The alarm lights, failing lights, fire and shaking keep their normal speed, for the reason below. The main menu is never sped up.
- Two red alarm lights inside the pod keep turning after the hatch closes. They turn slowly on purpose, because fast red flashing can trigger seizures.

### The main menu

- Dusk, looking up from close to the pod, which is damaged and askew on a jagged rock. "Medusa V Escape Pod 23" is written on it. The wreck burns in the distance and VOIDFLIGHT is in the sky in bright purple.
- Fades in over 1.2 seconds, waits 1.8, then Survive and Replay fade in. Replay restarts the intro. Survive shows the four difficulty levels (the placement is Claude's placeholder), and choosing one fades to black and opens the main screen.
- The version number is small, in the upper right corner, and appears with the buttons.

## The main screen

This is one of many possible main screens. They will all have a similar if not identical layout.

- The inside of the pod from slightly above: worn, janky and a bit damaged. One light is broken and flickers once or twice every 10 to 15 seconds, so the left side is mostly dark.
- **Top row, 40/20/20/20%:** life support, food, water, first aid.
- **Monitor:** large, slightly curved, and the most important gameplay element. Nothing in the room may block it. Tooltips may cover part of it, and the life support overlay covers it. It shows a network of one or more cameras that the player may have to switch between. The default view is purple rocks with the flaming wreck.
- **Below it:** the chair (not clickable), ship status on the right, a side table with a comms device on the left, and the Sleep Pod.
- On a phone or tablet, everything that can be tapped glows in turn: 0.5 seconds up to full and 0.5 seconds back to nothing, both easing out, then a 4-second wait, so each one glows once every 5 seconds. The first starts when the screen has faded in, and each of the others 0.25 to 0.5 seconds after the one before, in a random order picked once per game (decided by the owner). On a computer, things light up on hover instead.
- Claude's placeholders for the glow: it looks like the hover highlight, it hides while a pop-up is open, and it is faint and steady on devices set to reduce motion.
- No words except the thirst label. Names appear on hover, or tap and hold on a phone.
- On a phone, names stay clear of the thumb: left and up, else left and down, else right and up. In the upper left corner they appear far down.
- Displays for things that aren't in the game yet stay dark.
- **Life support** opens a large overlay with big icons. The small display is for a glance. The overlay shows the recycler's efficiency and has its switch and the Water Intake.
- **Water** opens the tank, with Drink. **Ship status** shows the clock and the power, with Rest. These placements are Claude's.
- **Communications log** shows the time, then everything that happened. "I rested for 4 hours." "I used a med kit." "I became Hungry." are the owner's samples. The rest of its lines are temporary. Its light blinks when there is something new.
- **Sleep Pod** (called the stasis pod before 0.2): closed while the player sleeps, open otherwise. Clicking it offers Sleep.
- Other pop-ups open below the monitor. Food and First Aid have nothing in them yet.
- **Test panel:** a tool for the owner, not part of the finished game. A small Test button in the lower right corner opens a list of every number, and changes show right away. It leaves the displays uncovered.

## Technology

- JavaScript in the browser. Steam is the primary platform in the long run, through a desktop wrapper such as Electron, with a browser version if possible. Godot was considered and not chosen.
- The desktop version is a later goal. For now, all work happens in Claude.
- Numbers are in CSV files and text is in YAML files. The owner chose YAML over JSON on Claude's suggestion.
- The owner wants to be able to edit every data file themselves, offline, without Claude.
- Steam asks developers to disclose AI-made content that players see, which covers the current art. Check the current rules before release.

## Undecided

- The final title
- What clicking food and first aid does
- What can be clicked in the monitor, and where the pod's controls go
- How the player gathers anything without going outside
- How the pod moves
- Green, yellow and red status colors, and whether they apply to things the player has or lacks
- The inventory
- Saving. For now, closing the page ends the game.
- What breaks, how repairs work, and what they cost
- What else changes between runs
- RPG systems, combat, characters and sound

## To-do list

- Something that points the player to the Sleep Pod at the start, like a bouncing arrow
- A full tutorial

## To watch in playtests

- Whether the 40-hour day confuses players
- Whether the pod names blur together: escape pod, Sleep Pod, Pod AI, long-term stasis pod
