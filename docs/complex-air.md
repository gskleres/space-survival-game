# The complex air system

Designed with the owner on 29 and 30 December 2026, then set aside on purpose. The game uses the simple O2 Replenisher in `design.md` instead. These notes are for a more complex version later.

- The pod's air holds a hidden number of "molecules" of each gas. The system tries to keep it at 21% oxygen and 79% nitrogen.
- A reserve tank holds oxygen, which still goes down over time.
- Inputs and outputs are game resources, and knowledge is one of them.

| Device | Needs | Gives |
|---|---|---|
| Air Analyzer | Nothing | Data on the air |
| CO2 Remover | Power | Less CO2 in the pod, and stored CO2. Any beyond its capacity is vented and lost. |
| O2 Recycler, water mode | Stored CO2, water, some power | O2 to the tank, methane |
| O2 Recycler, power mode | Stored CO2, a lot of power | O2 to the tank, carbon dust |
| O2 Tank | Nothing. The recycler can refill it. | O2 when requested |
| O2 Replenisher | O2 from the tank. Data is optional. | O2 to the room |

- The player can push any amount of oxygen into the room by hand, with or without data.
- The point is hard choices: which device gets the precious supplies, or whether to accept the losses and hope to finish a spaceship first.

Real chemistry behind the two modes, from Claude: in water mode, CO2 and hydrogen make water and methane, and splitting the water gives the oxygen. In power mode, heat and electricity pull oxygen out of CO2. Each recovers about half on its own, and turning the leftover carbon monoxide into carbon dust gets closer to all of it.

**Claude's suggestions, not agreed:** broken devices each hurt in a different way, a carbon monoxide leak as a malfunction, and methane as ship fuel.
