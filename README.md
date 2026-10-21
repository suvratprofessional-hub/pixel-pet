# pixel-pet

A playable Claude pet for Claude Code. It lives in a little room just above your prompt and you can play with it.

The pet is the orange pixel creature, drawn at twice the detail and given a face that changes with its mood. Its room holds a bed, a plant, a ball, a laptop on a crate and a mug of coffee.

## Install

At the prompt of a terminal session:

```
/plugin install prompt-pet --marketplace suvratprofessional-hub/pixel-pet
```

Answer `y` to add the marketplace, then pick a scope (user installs it for all your conversations).

From a shell:

```bash
claude plugin install prompt-pet --marketplace suvratprofessional-hub/pixel-pet
```

In the Claude desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `suvratprofessional-hub/pixel-pet`, then **Add plugin**.

## Play with it

**Buttons under the room**

| Button | What happens |
| --- | --- |
| Pet | A hand pats its head; heart eyes, blush and floating hearts |
| Feed | A cookie drops in and gets eaten in three bites (it refuses when full) |
| Throw ball | A tennis ball bounces in and it head-butts it |
| Dance | Headphones on, music notes, hopping side to side |
| Nap / Wake up | It walks to its bed in a nightcap and sleeps; waking, it stretches and yawns |

**With the mouse (desktop app)**

- Its eyes follow your pointer around the room, and it leans toward you.
- Hover its head to pat it, its belly to make it giggle, its feet to tickle it, an arm to make it wave.
- Press and hold on it to boop it.
- Hover the ball to kick it, the laptop to light up its screen, the plant to make it sway. Click the plant for a flower.

**While Claude works**, the pet puts on glasses, walks to the laptop and types, and the line under the room says what Claude is doing. When Claude finishes a reply, it cheers.

**Stats**: happiness, fullness and energy bars and a level. Hunger slowly grows and naps restore energy. The pet remembers its stats between sessions.

**Command**: `/pet` pets it; `/pet name <name>`, `/pet stats`, `/pet hide` and `/pet show` do what they say.

In a terminal, the pet is drawn as text, with the same buttons and stats.

## Uninstall

```bash
claude plugin uninstall prompt-pet
```
