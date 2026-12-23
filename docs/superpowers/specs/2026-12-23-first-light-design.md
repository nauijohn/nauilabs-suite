# First Light design

A product landing page for a made-up lever espresso machine. The hook: you pull a shot yourself. The page starts before dawn, the sun comes up as the coffee pours, and you find out whether you made it sour, balanced, bitter or uneven.

**Why:** the owner's portfolio needs a product landing page people remember. It should show product storytelling, real-time 3D on the web, and a simulation with real science behind it. Success: someone pulls a shot within ten seconds of arriving, then pulls another to do better.

**Not in scope:** backend, accounts, real payments, routes, milk drinks, dose or temperature controls, saved shots.

**Failure would be:** a 3D model you can only spin; a simulation whose results feel random; a page that is useless without 3D, a mouse or sound.

## Approaches considered

1. **One live 3D stage used by the hero and the machine tour (chosen).** The machine you pulled is the one you then look around. Costs a large lazy-loaded chunk.
2. Pre-rendered image sequences. Lighter on the device, but the lever, pour and glass colour stop being live, and the frames weigh more than the model.
3. A 2D illustrated machine. Easiest, but it wastes a very good open model and looks like Tuesday.

## The page

Reference mock-ups, rendered from the real assets: [dawn](../plans/first-light/dawn-desktop.jpg), [day](../plans/first-light/day-desktop.jpg), [phone](../plans/first-light/dawn-phone.jpg), [pour](../plans/first-light/pour-closeup.jpg), [lever down](../plans/first-light/lever-down.jpg). Match their composition and colour. Two known faults to fix: on the phone the lever overlaps the intro text, and in the pour close-up the streams miss the spouts and the glass is too narrow.

### 1. Hero

Headline: **Pull the first good thing of the day.**
Intro: "Pick a grind, pull the lever down and let go. Take the glass when it looks right."

Controls sit on a solid paper panel: a grind slider (11 steps, starts at 9, which is too coarse), a Gentle/Full choice, and the main button. The lever can also be dragged directly in the 3D scene.

| Phase | What happens | Main button |
| --- | --- | --- |
| Ready | Machine idle before dawn. | Pull the lever |
| Pulling | Lever follows the pointer, or swings down over 0.5 s when the button is used. | disabled |
| Pouring | Lever climbs back by itself, two streams fall, the glass fills, the sky brightens. Headline and intro fade out. Weight and pressure show live. Grind is locked. | Take the glass |
| Done | Streams stop, lever returns to the top, the result replaces the headline. | Pull another |

- Letting go before a quarter of the travel springs the lever back and pours nothing.
- The glass is taken automatically at 60 g.
- The sun is fully up at 30 g. Once a shot has finished the page stays in daylight, including for later shots.
- The pour plays at three times real speed; the result states the real time.

### 2. Result

Shown in the hero after each shot: taste headline, extraction percentage on a sour/balanced/bitter scale, one line of advice, then grind, grams and real seconds. For a second shot onward, also a one-line comparison: "Last time: 14%, sour."

| Taste | Headline | Explanation | Advice |
| --- | --- | --- | --- |
| Sour | Sharp and sour. | The water left before it reached the sweetness. | If grind is 5 or more: "Try a finer grind." Otherwise: "Let it run a little longer." |
| Balanced | Sweet and even. | You landed where most people like their coffee. | "Now try it one step finer." |
| Bitter | Dark and bitter. | The water stayed long enough to take the harsh parts too. | "Take the glass a little sooner." |
| Uneven | Sour and bitter at once. | The grind was so fine that it clogged. Water squeezed through a few gaps and missed the rest. | "Go coarser, or pull more gently." |

### 3. Tour: "Built to be pulled."

The same 3D stage stays pinned while the text scrolls past and the camera moves to each part. Four stops:

1. **The lever.** "Your arm sets the pressure. Pull it all the way for a strong push, or part way for a gentle one."
2. **The spring.** "Let go and a spring does the work, easing off as the coffee pours. That is why the lever rises by itself."
3. **The glass.** "No paper cup and no hidden parts. You watch the colour change and decide when to stop."
4. **The hood.** "Pick your glass." Three choices tint the hood live: Amber, Smoke, Sea. The choice carries into the reservation.

### 4. "Same beans. Four mornings."

Four cards, one per taste. Each has a small cross-section drawing of the coffee bed: coarse grains with water rushing through, even grains with even flow, even grains with long flow, fine grains with a few channels. "Try this one" sets the grind and pull, and returns to the hero ready to pull. The card tells you when to take the glass.

| Card | Grind | Pull | Take it at |
| --- | --- | --- | --- |
| Sour | 9 | Full | 30 g |
| Balanced | 4 | Full | 36 g |
| Bitter | 4 | Full | 60 g |
| Uneven | 1 | Full | 36 g |

Below the cards: "The numbers follow a published study of espresso extraction, simplified for this page. Real coffee varies, and your own taste wins." with a link to https://doi.org/10.1016/j.matt.2019.12.019.

### 5. Reserve

Name "First Light", $1,480, the chosen hood, size "49 cm wide, 46 cm deep, 71 cm tall with the lever up". Name and email fields, button "Reserve a demo machine". Above the button: "This is a portfolio demo. Nothing is sold, sent or saved." On success: "Reserved, in a pretend sort of way. Nothing was sent." 

### 6. Footer

Says it is a fictional product and portfolio project, and credits the model: "Machine model: Willoughsby Coffee Maker 1 by Kuba Wójcik, CC BY 4.0, adapted." with links to model and licence.

## The shot

Inputs: grind 1 (finest) to 11, pull 0 to 1, grams in the glass. Dose is fixed at 20 g. The exact, tested code is in Task 1 of the plan. It is fitted to Cameron et al. (Matter, 2020; [open copy](https://www.osti.gov/pages/servlets/purl/1973594)):

- At 6 bar and 40 g out, extraction stays between 20% and 23% across the study's grind range and peaks part way. Finer than that clogs and extracts less.
- Finer grinds pour more slowly. Lower pressure extracts slightly more.
- Below 17% is sour, above 23% is bitter, as the paper reports.

Our additions, not the paper's: grinds coarser than it tested, and calling the two finest grinds at 7 bar or more "uneven".

Pressure on screen starts at the pull's pressure and falls to 60% of it as the lever rises. That is for display; the calculation uses the pull's pressure.

## Look

**Before dawn:** sky from `#1b2540` through `#2e3a5e` to `#6d5a78`, cream text `#fff1d6`, cool light on the machine with one warm lamp from the left.
**Day:** sky from `#f3b840` through `#f7cb68` to `#fbe0a0`, coffee text `#2a1709`, bright warm light.
**Everything else:** paper `#fffaf0`, coffee `#2a1709`, muted text `#6a5236`, action red `#b3361f` with white text, field borders `#8f7753`. The four-mornings section is dark coffee `#3a1d0e` with cream text.

All text pairs above measured at 5.6:1 or better; field borders 4.1:1.

Type: Federo for headlines (a 1909-style face that suits the machine), Figtree for everything else. Sentence case. Corners 6px at most. No cream-and-serif luxury styling, no black-and-gold, no glass cards.

The model says "Willoughsby" on its back. Keep the camera on the front so it never shows.

## Access and fallbacks

- Every action works from a keyboard with ordinary controls. The canvas is decorative to assistive technology; phase changes and results are announced politely, live grams are not.
- Reduced motion: no camera moves, streams or gradual sunrise. The glass still fills and "Take the glass" still works; the day scene appears when the shot is done.
- No WebGL, or the model fails to load: a still image replaces the stage and the glass is drawn in HTML/SVG. The whole simulation still works.
- Sound is off until the visitor turns it on.
- Works from 320 px wide.
- Leaving the tab pauses the pour.
