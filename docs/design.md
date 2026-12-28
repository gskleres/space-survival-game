# Design so far

Treat everything here as the owner's working idea unless it is marked **Decided** or **Claude's placeholder**. Only the owner can make something Decided. Last updated 28 December 2026.

## The game

- Space exploration, roguelike survival and RPG with some horror. It will likely lean away from horror a bit and more into roguelike survival.
- Survival is all that matters.
- Entirely turn-based. The player chooses actions from options. Choices affect their resources and can lock or unlock later opportunities.
- Realistic but obviously, deliberately pixelated. Medium pixel size.
- Plays on phone and computer.

## Story

- Space Station Medusa V is an industrial mining station, big enough for about 100 people and millions of tons of ore, with docks for cargo ships. A catastrophic failure sends it crashing onto its planet. The player doesn't know how it happened.
- The player reaches Escape Pod 23, a tiny reinforced yellow capsule, very efficient with storage but barely big enough for 4 people. It was only meant to last a few days until rescue.
- The planet has jagged gray rocks and a sickly purple dusty haze, lit by a burning sun. Going outside means instant death.
- The player is never shown, only implied. The one exception is a vague, blurry shape in the closed stasis pod.
- The pod can move around. How is undecided.

## Five paths to victory

1. Get rescued back into space.
2. Find a working spaceship in the wreckage of Medusa V. This could involve clearing many different obstacles.
3. Build your own spaceship.
4. Secure a long-term stasis pod in a stable state. The one in the escape pod can't last long enough.
5. Learn to live on the planet.

Finding other escape pods isn't a victory. It's a series of actions and opportunities that help make the five possible.

An earlier idea, that every run starts with finding a flyable ship, was dropped. The player might still move to something like a better pod, but the interface stays the same so they gain mastery over it.

## Difficulty

- Easy, Medium, Hard and Brutal start with four, three, two and one person's share of the pod's supplies. How many days a share lasts is undecided.
- A newer idea that may refine or replace this: on Easy everything is there, while on harder levels the pod is more damaged and more random items are lost.
- There will probably be a much more detailed inventory later.

## Stats

- **Life support:** health, oxygen, hunger, thirst, energy, exhaustion
- **Stockpiles:** food, water, first aid. Shown with leading zeros; 99 is the maximum for now.
- **Ship status:** day, fuel, hull stability
- Stored as floating point and always shown as integers, generally rounded down.

## Rules

- Energy is the player's, not the ship's. When it runs out they have to sleep.
- A day is not exactly a day. It begins when the player wakes, with a set amount of energy and zero exhaustion.
- Any action that takes time raises exhaustion, and activity raises it more. It's impossible to keep up with, so each day must end regularly.
- Most actions also lower energy. Eating raises energy and lowers hunger.
- When exhaustion exceeds energy there is a small chance of passing out after an action. The owner plans to use "greater than or equal to" for checks like this. Comparing the rounded numbers would always match the screen. Formulas are undecided.
- Drinking lowers thirst; going without raises it.
- High hunger without eating causes penalties, still undecided.
- Health falls from too little food or water, and from wounds.
- Death comes after 3 minutes without oxygen, 3 days (72 hours) without water or 3 months without food, all in game time.
- Actions are measured in minutes, shown as hours and minutes above 60.
- A day should take about 2 to 10 minutes of real decision-making.

## Cutscenes

Still images that may move in a direction, optionally in parallax layers, with text. The first idea was that the player presses a button to advance; the intro advances by itself.

### The intro

1. The view travels down to the burning station above the purple planet. "A catastrophic failure sends Space Station Medusa V plummeting to its planet."
2. From inside the yellow pod, through its window: workers run for pods, are trapped under rubble or lie unconscious, with no wounds, gore or blood. "You barely reach your escape pod." The hatch closes: "The others were not so lucky..."
3. The view pans from the wreck to the pod. "The planet does not support human life." When the camera stops: "You must survive and find a way to escape."

- Whole lines fade in over 0.4 seconds, one every 0.5 seconds. Finished scenes stay up for about 5 seconds, then fade to black.
- Two red alarm lights inside the pod keep turning after the hatch closes. They turn slowly on purpose, because fast red flashing can trigger seizures.

### The main menu

- Dusk, looking up from close to the pod, which is damaged and askew on a jagged rock. "Medusa V Escape Pod 23" is written on it. The wreck burns in the distance and VOIDFLIGHT is in the sky in bright purple.
- Fades in over 1.2 seconds, waits 1.8, then Survive and Replay fade in. Replay restarts the intro. Survive fades to black and opens the main screen.
- The version number is small, in the upper right corner, and appears with the buttons.

## The main screen

This is one of many possible main screens. They will all have a similar if not identical layout.

- The inside of the pod from slightly above: worn, janky and a bit damaged. One light is broken and flickers once or twice every 10 to 15 seconds, so the left side is mostly dark.
- **Top row, 40/20/20/20%:** life support, food, water, first aid.
- **Monitor:** large, slightly curved, and the most important gameplay element. Nothing in the room may block it. Tooltips may cover part of it, and the life support overlay covers it. It shows a network of one or more cameras that the player may have to switch between. The default view is purple rocks with the flaming wreck.
- **Below it:** the chair (not clickable), ship status on the right, a side table with a comms device on the left, and the stasis pod.
- No words except "Day". Names appear on hover, or tap and hold on a phone.
- On a phone, names stay clear of the thumb: left and up, else left and down, else right and up. In the upper left corner they appear far down.
- **Life support** opens a large overlay with big icons. The small display is for a glance.
- **Communications log** shows the day, then everything that happened: "I rested for 4 hours." "I used a med kit." "I became Hungry." are the owner's samples.
- **Stasis pod** has two instant states: open and empty, or closed with someone inside behind dark blue, blurry glass. Clicking switches them for now.
- Other pop-ups open below the monitor and are empty.
- **Claude's placeholder:** every starting number, and the maximums of 100 (stats and ship status) and 999 (day). They are in `game/data/stats.csv`.
- Ship status gets very tight on wide screens at day 999 with fuel at 100.
- A number of 100 or more uses thinner digits so it fits. Claude's choice; the owner tested 0.1 and liked it, but didn't mention the digits.
- **Test panel:** a tool for the owner, not part of the finished game. A small Test button in the lower right corner opens a list of every number, and changes show right away. It leaves the displays uncovered.

## Technology

- JavaScript in the browser. Steam is the primary platform in the long run, through a desktop wrapper such as Electron, with a browser version if possible. Godot was considered and not chosen.
- The desktop version is a later goal. For now, all work happens in Claude.
- Numbers are in CSV files and text is in YAML files. The owner chose YAML over JSON on Claude's suggestion.
- The owner wants to be able to edit every data file themselves, offline, without Claude.
- Steam asks developers to disclose AI-made content that players see, which covers the current art. Check the current rules before release.

## Undecided

- The final title
- What clicking food, water, first aid, ship status and the stasis pod does
- What can be clicked in the monitor, and where the pod's controls go
- How the player gathers anything without going outside
- How the pod moves
- Green, yellow and red status colors, and whether they apply to things the player has or lacks
- Penalties, formulas, days per share and the inventory
- What else changes between runs
- RPG systems, combat, characters and sound
