# Patches

## 0.4 (2 January 2027)

The owner's verdict: green light. The first playtest was a red light, and the shorter names in the list came after it.

- The next action bar at the bottom of the main screen: the action that is ready, and an arrow that does it.
- Tapping the bar opens a list of every action, in five groups with icons. Long lists move one item at a time with arrows.
- Sleeping, resting, piloting, drinking and making oxygen open a smaller pop-up with + and - to set how long or how much. In the list they show only their name.
- Actions that can't be done yet are grayed out, with what they need in bold red.
- The displays only give information now. All their action buttons moved to the bar.
- The Test button moved up, above the bar.

Not part of 0.4: explaining the goal or what to do first, and new systems.

## 0.3 (1 January 2027)

The owner's verdict: "I think it's a green light but if I'm being honest I had no idea what I was doing and I did not achieve a victory or a loss." They chose to merge it as it is and make sense of it in the next patch.

- A game the player can win: charge the Distress Beacon, send the distress signal, receive the reply and the return signal, confirm, and survive until the rescue fleet arrives.
- Basic Drones, opened by tapping the monitor. They look for water or scrap, alone or piloted.
- Scrap repairs the solar panel in two steps, in Ship Status.
- The beacon is in the Communications Log. The Pod AI says what each signal needs and when it comes.
- The beacon's numbers are 5 times smaller than the owner's full ones. `game_length` in `rules.csv` sets this.
- The monitor glows and lights up like everything else that can be tapped.
- The test panel also changes scrap, drones, the solar panel and the beacon.

Not part of 0.3: food, exhaustion, other repairs and saving.

## 0.2 (1 January 2027)

The owner's verdict: green light. The first playtest was a red light, and the tap to fast forward the intro and the glow on what can be tapped were added after it.

- A game the player can lose. They manage oxygen, water, thirst and solar power, and die 3 minutes after the oxygen runs out or after 72 hours without water.
- Four difficulty levels, chosen after Survive.
- The clock shows DD:HH:MM on a 40-hour day, and only moves when the player acts.
- A tap during an intro scene plays it 10 times faster until the scene ends. Flashing lights, fire and shaking stay at normal speed, for safety.
- On phones and tablets, everything on the main screen that can be tapped glows in turn.
- The opening: the player wakes up in the Sleep Pod to a message from the Pod AI.
- Actions: sleep, rest, drink, add water to make oxygen, and switch the recycler on or off.
- The log records what happens, with the time. A Game Over screen leads back to the main menu.
- Energy is gone. Displays for things that aren't in the game yet are dark.
- The test panel changes the clock and all the new numbers. Reset goes back to the start of the chosen difficulty.
- The rules, difficulty levels, thirst labels and main screen text are in `game/data/`.
- The design for the next patch is in `next-patch.md`, and the detailed air system is in `complex-air.md`.

Not part of 0.2: winning, food, exhaustion, repairs, new water and saving.

## 0.1 (28 December 2026)

The owner's verdict: "This tests great."

- The intro, main menu and main screen are one game. Survive fades to black and opens the main screen.
- Numbers are in CSV files and text is in YAML files, in `game/data/`.
- A mistake in a data file shows a page naming the file and line instead of starting the game.
- A test panel, opened with the Test button in the lower right corner of the main screen, changes the stats, stockpiles, ship status and day while playing. Reset puts back the numbers from the data file. It can be removed before release.
- The version number is in the upper right corner of the main menu.
- Playable on the phone through a private page. The link is in `README.md`.

Not part of 0.1: actions, stat formulas and the desktop version.

## Before 0.1

- Intro and main menu mockup. The owner's verdict: "This is perfect."
- Main screen mockup. The owner's verdict: "This looks great in both views."
