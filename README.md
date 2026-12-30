# pixel-pet

<img src="docs/preview.svg" width="100%" alt="The pet in its room, celebrating New Year, Diwali, Holi, Halloween and Christmas in turn">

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
| Nap and compact | From a quarter of the context window on: the same nap, and the conversation is compacted while it sleeps (see Energy) |

**With the mouse (desktop app)**

- Its eyes follow your pointer around the room, and it leans toward you.
- Hover its head to pat it, its belly to make it giggle, its feet to tickle it, an arm to make it wave.
- Press and hold on it to boop it.
- Hover the ball to kick it, the laptop to light up its screen, the plant to make it sway. Click the plant for a flower.

**While Claude works**, the pet puts on glasses, walks to the laptop and types, and the line under the room says what Claude is doing. When Claude finishes a reply, it cheers.

**Stats**: happiness, fullness and energy bars and a level. Hunger slowly grows, and a short nap cheers it up. The pet remembers its happiness, fullness and level between sessions.

## Energy is your context window

The energy bar is the room left in the conversation's context window. A new conversation starts with plenty; as the window fills, the pet runs down, gets sleepy and in the end is too tired to play.

As each quarter of the window fills, the pet yawns and asks for a nap. You then have two:

- **Nap** is a short rest that cheers it up. Your conversation is left as it is, so its energy stays where it was.
- **Nap and compact**, there once a quarter of the window is in use, brings its energy back: the pet goes to bed while Claude Code compacts the conversation, just as `/compact` does, and wakes with the space that freed. Compacting replaces the earlier messages Claude works from with a summary, and uses some tokens.

It also sleeps whenever you run `/compact` or Claude Code compacts by itself.

## Make it bigger, smaller or hide it

**Smaller** and **Bigger**, under the room, step through three sizes. **Hide** puts the room away and leaves a **Show** button in its place. `/pet hide` takes that button away too, until you run `/pet show`. New conversations open the way you left it.

In a terminal the pet is text, so only **Hide** applies there.

## Festivals

The room dresses up for the festivals where you are: decorations on the ceiling, a centrepiece, something in the air, an outfit and a festival treat for the pet. Your region comes from your computer's time zone, and nothing leaves your computer.

| Region | Some of its festivals |
| --- | --- |
| South Asia | Diwali, Holi, Navratri & Durga Puja, Ganesh Chaturthi, Raksha Bandhan, Sankranti & Pongal, Baisakhi, Eid |
| Southeast Asia | Lunar New Year, Songkran, Vesak, Hari Raya, Mid-Autumn, Deepavali, Loy Krathong |
| East Asia | Shōgatsu, Lunar New Year, Lantern Festival, cherry blossoms, Dragon Boat, Tanabata, Mid-Autumn |
| Middle East & North Africa | Ramadan, Eid al-Fitr, Eid al-Adha, Nowruz, Purim, Hanukkah |
| Africa | Timkat, Africa Day, New Yam Festival, Enkutatash, Easter, Eid |
| Europe | Carnival, St Patrick's Day, Easter, May Day, St John's Eve, Oktoberfest, Halloween, Christmas |
| Nordic countries | Påsk, Walpurgis & Vappu, Midsummer, crayfish parties, St Lucia, Jul |
| Russia & neighbours | New Year, Orthodox Christmas, Old New Year, Maslenitsa, Nowruz, Orthodox Easter, Kupala Night |
| North America | Valentine's, Canada Day, Fourth of July, Halloween, Thanksgiving, Hanukkah, Christmas, Kwanzaa |
| Latin America | Three Kings, Carnival, Independence fiestas, Día de Muertos, Las Posadas |
| South America | Carnival, Festas Juninas, Inti Raymi, Feria de las Flores, Fiestas Patrias, Navidad |
| Oceania | Matariki, Heiva i Tahiti, Wattle Day, summer Christmas |

| | |
| :---: | :---: |
| <img src="docs/lunar-new-year.svg" alt="The pet's room at Lunar New Year"><br>Lunar New Year | <img src="docs/eid.svg" alt="The pet's room at Eid"><br>Eid |
| <img src="docs/enkutatash.svg" alt="The pet's room at Enkutatash"><br>Enkutatash | <img src="docs/midsummer.svg" alt="The pet's room at Midsummer"><br>Midsummer |
| <img src="docs/muertos.svg" alt="The pet's room at Día de Muertos"><br>Día de Muertos | <img src="docs/songkran.svg" alt="The pet's room at Songkran"><br>Songkran |

Press **Festivals** to pick another region, try any of its festivals, or turn the decorations off. **Celebrate** throws a little party.

Dates are worked out on your computer. Those that follow the moon can differ by a day where you live; Hindu dates and Matariki are built in up to 2035.

## Commands

`/pet` pets it; `/pet name <name>`, `/pet stats`, `/pet size small`, `medium` or `large`, `/pet hide` and `/pet show` do what they say.

`/pet festival` lists what is coming up; `/pet festival <name>` tries one, `/pet festival auto` follows the calendar again and `/pet festival off` turns decorations off. `/pet region <name>` picks a region, `/pet region auto` uses your time zone. `/pet celebrate` celebrates.

In a terminal, the pet is drawn as text, with the same buttons and stats.

## Uninstall

```bash
claude plugin uninstall prompt-pet
```

## License

[MIT](LICENSE), for the code in this repository. Claude and its pet character belong to Anthropic, and the license does not cover them.

---

Unofficial and fan-made; not made or endorsed by Anthropic.
