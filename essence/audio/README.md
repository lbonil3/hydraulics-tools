# Recording the narration for "Essence of Hydraulics"

The app plays a recorded MP3 for each step when the file exists in `essence/audio/`. When a file is missing it falls back to the browser's own voice, so recordings can be added a chapter at a time.

## What still needs recording

Nothing. All 273 files are recorded. If a chapter's words change, re-record just the files whose text changed, and add any new chapter to the RECORDED list in `scripts/narration-script.js` once its files arrive.

## Speed

Record at a normal, calm pace (about 135 to 145 words a minute), the same as the first recordings. The app plays everything at **1.5× by default** without changing the pitch, and the viewer can pick 1×, 1.25×, 1.5×, 1.75× or 2×. Recording fast instead would make 1× the only comfortable speed and 1.5× too fast.

## What to ask the voice tool for

- **Voice:** the same calm, warm male US voice as the first recordings, if the tool still has it. Otherwise one calm, warm, unhurried narrator for every file, like a patient teacher at a whiteboard.
- **Pace:** slow and even, about 135 to 145 words a minute, with a clear breath between sentences.
- **Where the script says `[pause 2 seconds]`:** leave two seconds of silence. Do not read the words in brackets.
- **No music, no sound effects,** and about a quarter second of silence at the start and end of each file.
- **Format:** MP3, mono, 44.1 kHz, 96 to 128 kbps. One file per row, named exactly as shown (lower case).

## How to say a few things

- Single letters are read as letters: "Q equals C times i times A", "S", "n", "R", "h", "K", "D 50".
- "HY-8" is "H Y eight". "HEC-RAS" is "heck rass". "HEC-HMS" is "heck H M S". "HEC-14" is "heck fourteen", "HEC-18" is "heck eighteen".
- "FEMA" is "fee-muh". "CLOMR" is "clo-mer". "2D" is "two D".
- "0.35" is "zero point three five". "0.0015" is "zero point zero zero one five".
- "3,600" is "thirty-six hundred". "12,000" is "twelve thousand".

## Prompt you can paste into the voice tool

> Read each line below as a separate MP3 file with the file name given. Use one calm, warm, unhurried narrator voice for all of them, at about 140 words a minute, with a short breath between sentences. Where a line contains [pause 2 seconds], leave two seconds of silence and do not read the bracket. No music or effects. Export MP3, mono, 44.1 kHz, 128 kbps.

Then paste the lines for one chapter at a time from the script below, or upload `narration-new.csv` if the tool takes a spreadsheet.

## Where the files go

Put the MP3s in `essence/audio/`. On GitHub: open that folder, choose **Add file**, then **Upload files**, drag the MP3s in, and press **Commit changes**. Or send them as a zip in the project chat. A minute or two after they are on GitHub the live app uses them. Nothing else needs to change.

## The script (273 files)

### Chapter 1: What "100-year" really means (recorded)

| File | What to say |
| --- | --- |
| `odds-01.mp3` | Engineers talk about the 100-year storm. The name makes it sound like something that comes once a century. That is not what it means. |
| `odds-02.mp3` | Here is one year, drawn as a hundred squares. The 100-year storm is one square: a 1 in 100 chance, every year, of a storm at least that big. |
| `odds-03.mp3` | Next year the dice are rolled again. The storm has no memory. Having one last year does not make this year any safer. |
| `odds-04.mp3` | So ask a better question. Over the thirty years a road might stand, what is the chance of seeing that storm at least once? |
| `odds-05.mp3` | Each year it misses with a chance of 99 in 100. To miss thirty years in a row, multiply 0.99 by itself thirty times. That leaves about 74 percent. |
| `odds-06.mp3` | Whatever is left over is the chance it does happen. Written out: P equals one, minus one minus p, to the power n. |
| `odds-07.mp3` | For the 100-year storm over thirty years, that is 26 percent. About one chance in four. |
| `odds-08.mp3` | What if it is a 10-year storm instead? [pause 2 seconds] Now p is 0.1, ten squares out of a hundred. Over the same thirty years the chance climbs to 96 percent. You should expect to see it. |
| `odds-09.mp3` | What if the road stands for a hundred years? [pause 2 seconds] Back to the 100-year storm, but now n is 100. The chance is 63 percent. Even the 100-year storm is more likely than not to show up. |
| `odds-10.mp3` | Your turn. Drag the yellow dot along the curve to change the number of years. |
| `odds-11.mp3` | So a design storm is a choice about risk, not a promise about dates. The design criteria say which storm each kind of structure is sized for, and every facility is also checked against the 100-year flood. |

### Chapter 2: Why steeper is faster (recorded)

| File | What to say |
| --- | --- |
| `ditch-01.mp3` | Water in a ditch is in a tug of war. On one side, gravity, pulling it down the slope. |
| `ditch-02.mp3` | On the other side, the bed and banks, dragging on every bit of water that touches them. That is friction. |
| `ditch-03.mp3` | The water speeds up until the drag grows to match the pull. From there on, the depth and the speed hold steady. That steady state is called normal depth. |
| `ditch-04.mp3` | Cut across the ditch. The flow is simply the area of water times how fast it moves. |
| `ditch-05.mp3` | And the speed is the score of the tug of war. A steeper slope, S, pulls harder. A rougher lining, n, drags more. R is the water area divided by the wetted edge, so a compact section slips through easier. |
| `ditch-06.mp3` | What if the same ditch is twice as steep? [pause 2 seconds] Gravity pulls harder. The water runs faster, so the same flow fits in less depth. |
| `ditch-07.mp3` | What if the grass grows tall and rough? [pause 2 seconds] More drag. The water slows down, and it has to pile up deeper to carry the same flow. |
| `ditch-08.mp3` | One more thing rides on depth and slope: the pull of the water on the lining itself. Too much and the grass is torn out. So a ditch is checked for that pull, not only for whether the water fits. |
| `ditch-09.mp3` | Your turn. Drag the yellow dot at the low end of the ditch to tilt it. Watch the depth, the speed and the pull on the lining. |
| `ditch-10.mp3` | That is Manning's equation. Every ditch, gutter and pipe flowing partly full in this guide is this same tug of war. |

### Chapter 3: Three heights that add up (recorded)

| File | What to say |
| --- | --- |
| `energy-01.mp3` | Here is a smooth channel, seen from the side, with the flow coming from the left. Below it is the same channel seen from above. |
| `energy-02.mp3` | Water carries its energy in three forms, all measured as heights. The first is elevation: how high the channel bed sits above a level we choose, called the datum. Call it z. |
| `energy-03.mp3` | The second is depth, y. The deeper the water, the harder its weight pushes, just as the pressure grows toward the bottom of a pool. |
| `energy-04.mp3` | The third is speed. Moving water carries energy in its motion, written as a height too: V squared over 2g, the velocity head. |
| `energy-05.mp3` | Stack the three and the top of the stack is the energy line. With no losses it stays level all the way along. |
| `energy-06.mp3` | Now narrow the channel in one spot. The same flow has to get through, and flow is speed times area, so in the narrow part the water must go faster. |
| `energy-07.mp3` | Faster means a taller velocity head. The energy line cannot rise, so the depth has to give some up. The water surface dips through the narrow part, here by a third of a foot. |
| `energy-08.mp3` | What if the channel widens instead? [pause 2 seconds] Slower water and a smaller velocity head, so the depth grows. Through a wide spot the water surface rises a little, which surprises most people. |
| `energy-09.mp3` | Your turn. Drag the yellow dot on the bank of the narrow part to change its width. The three heights trade places, and their total stays the same. |
| `energy-10.mp3` | That is the energy equation. Real water also loses a little energy to friction and at every bend and structure, so the real energy line always slopes down. And squeeze too hard and the flow cannot fit through at all. That limit is critical flow, the next chapter. |

### Chapter 4: Calm or rushing (recorded)

| File | What to say |
| --- | --- |
| `critical-01.mp3` | Take a wide channel carrying a steady flow: 20 cubic feet per second for every foot of width. Here it runs four feet deep. |
| `critical-02.mp3` | Measured from the bed, its energy is the depth plus the velocity head. Here that is 4 feet plus 0.39 feet. Call the total E, and mark it on a chart of depth against energy. |
| `critical-03.mp3` | Now ask what other depths could carry the same flow. Shallower water has to move faster, so more of its energy is speed. Trace every possible depth. |
| `critical-04.mp3` | The curve has a nose. Below a certain energy this flow cannot pass at all. The depth at the nose is called critical depth. |
| `critical-05.mp3` | Critical depth depends only on the flow per foot of width: the cube root of q squared over g. Here that is 2.32 feet. |
| `critical-06.mp3` | Above it the flow is deep and calm, called subcritical. Below it, shallow and rushing, called supercritical. The Froude number tells you which: below one is calm, above one is rushing. |
| `critical-07.mp3` | What if this same energy has to be carried shallow? [pause 2 seconds] The curve gives a second depth with exactly the same energy: about 1.46 feet, moving at almost 14 feet per second. Its Froude number is about 2. |
| `critical-08.mp3` | Rushing water cannot stay that way when it meets slower water downstream. It leaps up in a churning hydraulic jump and loses much of its energy. That is why fast outlets get a careful look. |
| `critical-09.mp3` | Your turn. Drag the yellow dot along the curve and watch the depth, the speed and the Froude number change. |
| `critical-10.mp3` | This is why calm flow is computed from downstream up: calm water feels what lies ahead of it. Rushing flow is controlled from upstream. And designs avoid flow right at critical depth, where the surface is unstable. |

### Chapter 5: From one raindrop to a peak flow (recorded)

| File | What to say |
| --- | --- |
| `rain-01.mp3` | Start with one raindrop on a bare hillside. Where does it go? |
| `rain-02.mp3` | Downhill, to the low point. Call that the outlet. From the far corner the trip takes a while. That travel time has a name: the time of concentration. |
| `rain-03.mp3` | Now let it rain everywhere, at a steady rate. At first only the ground beside the outlet has had time to deliver. |
| `rain-04.mp3` | Keep raining. More and more of the hillside is feeding the outlet, so the flow there keeps climbing. |
| `rain-05.mp3` | Once the farthest drop arrives, the whole hillside is contributing. The flow stops climbing. That is the peak. |
| `rain-06.mp3` | So the peak is nothing more than how hard it rains times how much ground it rains on. |
| `rain-07.mp3` | Give them letters. Rain rate is i. Area is A. The peak flow is Q. |
| `rain-08.mp3` | But not every drop runs off. Some soaks in. Only a share of the rain, call it C, reaches the outlet. |
| `rain-09.mp3` | Put numbers on it. Ten acres of grass, four inches an hour, and about a third runs off. Fourteen cubic feet per second. |
| `rain-10.mp3` | What if this field becomes a parking lot? [pause 2 seconds] Almost nothing soaks in. C jumps from 0.35 to 0.9 and the same storm sends 36 cubic feet per second. Same rain, same ground, more than double the flow. |
| `rain-11.mp3` | Your turn. Drag the yellow dot on the peak up and down. You are changing C, the share that runs off. |
| `rain-12.mp3` | That is the rational method: Q equals C times i times A. In real work the rain rate comes from the county rainfall curve, read at the time of concentration. |

### Chapter 6: Short storms hit harder (recorded)

| File | What to say |
| --- | --- |
| `idf-01.mp3` | Here is a rain gauge. Leave it out in a storm and it collects a depth of water. The length of time you count is called the duration. |
| `idf-02.mp3` | Take the worst ten minutes of a big storm. About 1.1 inches falls in those ten minutes. Kept up for an hour, that would be 6.6 inches an hour. That is the rate, or intensity. |
| `idf-03.mp3` | Now take the worst hour of the same storm. More water falls in all, 2.4 inches, but over six times as long, so the rate drops to 2.4 inches an hour. |
| `idf-04.mp3` | Do that for every duration and you get the intensity curve. Short bursts are fierce. Long storms are gentler on average, even though they drop more water. |
| `idf-05.mp3` | The rate is just the depth divided by the duration. |
| `idf-06.mp3` | The curve for each county and storm is written with three numbers, called e, b and d. The rate is b over the duration plus d, raised to the power e. |
| `idf-07.mp3` | Which duration do you read? The one at which every part of the area is delivering at once: the time of concentration. Here that is 18 minutes, and the rate is 5.0 inches an hour. |
| `idf-08.mp3` | What if the time of concentration is shorter? [pause 2 seconds] Say ten minutes instead of eighteen. The rate jumps to 6.6 inches an hour, about a third more flow from the same ground. Small, quick areas feel the fiercest bursts. |
| `idf-09.mp3` | What if it is a rarer storm? [pause 2 seconds] The whole curve lifts. Here a rarer storm rains half again as hard at every duration. Each storm frequency has its own curve, and the design criteria say which one to use. |
| `idf-10.mp3` | Your turn. Drag the yellow dot along the curve to change the duration. Watch the rate fall and the depth in the gauge grow. |
| `idf-11.mp3` | So rainfall comes as a family of curves, one for each county and storm frequency, built from NOAA Atlas 14. Read the rate at your time of concentration, and never use less than ten minutes. |

### Chapter 7: The longest trip (recorded)

| File | What to say |
| --- | --- |
| `tc-01.mp3` | The time of concentration is the travel time from the farthest point of the area to the outlet. Follow one drop on that longest trip. |
| `tc-02.mp3` | First it crosses the ground as a thin sheet, slowed by every blade of grass. That leg is called overland, or sheet, flow. |
| `tc-03.mp3` | Then it reaches a channel, joins the other water, and moves much faster. |
| `tc-04.mp3` | Add the two legs and you have the time of concentration. |
| `tc-05.mp3` | Each leg has its own equation. The overland one, Kerby's, grows with the length and the roughness, N, and shrinks with the slope. |
| `tc-06.mp3` | The channel one, Kirpich's, depends on length and slope. Here: 19 minutes across 300 feet of grass, 16 minutes down 2,000 feet of channel. 35 minutes in all. |
| `tc-07.mp3` | What if the grass is paved over? [pause 2 seconds] The roughness N drops from 0.4 to 0.02. The overland leg shrinks from 19 minutes to about 5, and the whole trip from 35 minutes to 21. |
| `tc-08.mp3` | A shorter trip means reading the rainfall curve at a shorter duration, where the rate is higher. So paving raises the peak twice: more of the rain runs off, and it arrives faster. |
| `tc-09.mp3` | Your turn. Drag the yellow dot at the top of the slope to change the overland length. |
| `tc-10.mp3` | In real watersheds sheet flow soon gathers into rills and ditches, so the overland leg is kept short. The guide lists the equation for each kind of leg, and the rainfall rate is read at the total. |

### Chapter 8: How much rain runs off (recorded)

| File | What to say |
| --- | --- |
| `cn-01.mp3` | A storm drops five inches of rain on a field. How much of it runs off? |
| `cn-02.mp3` | At first, none. The plants, the dips in the ground and the dry topsoil take the first bite. That bite is called the initial abstraction. |
| `cn-03.mp3` | After that, runoff starts, but the soil keeps soaking up part of each new inch, a little less as it gets wetter. Plot runoff against rain and the curve bends toward the line where all of it runs off, but never reaches it. |
| `cn-04.mp3` | How thirsty the ground is gets a single number, the curve number. Low for deep sand under woods, and 98 for pavement. |
| `cn-05.mp3` | From the curve number comes S, the most the ground could ever hold: a thousand over the curve number, minus ten. The first bite is a fifth of S. |
| `cn-06.mp3` | Runoff is the rain minus that bite, squared, over the rain plus 0.8 S. Five inches on a curve number of 75 gives 2.45 inches of runoff, about half. |
| `cn-07.mp3` | What if the field is paved over? [pause 2 seconds] Raise the curve number to 98. The first bite almost vanishes, and nearly all of it runs off: 4.76 of the 5 inches. |
| `cn-08.mp3` | What if it only rains one inch on the field? [pause 2 seconds] Back to a curve number of 75. Almost nothing runs off, three hundredths of an inch. Small storms are mostly soaked up. Big ones overwhelm the ground. |
| `cn-09.mp3` | Your turn. Drag the yellow dot along the curve to change the rain. |
| `cn-10.mp3` | This runoff depth is what a hydrograph method spreads out over time, which the next chapter shows. The curve number itself comes from the soil group and the land cover, read from the published tables. |

### Chapter 9: Adding up the storm (recorded)

| File | What to say |
| --- | --- |
| `unit-01.mp3` | Here is the runoff from a storm in half-hour blocks: just the part that did not soak in. 0.4 inch, then 1.2, then 0.6. |
| `unit-02.mp3` | Start with a simpler question. If exactly one inch ran off, all at once, what flood would reach the outlet? That shape is the unit hydrograph. It rises, peaks and drains away. |
| `unit-03.mp3` | Its shape belongs to the watershed, not to the storm. This one, for a square mile, peaks at 484 cubic feet per second, an hour after the rain. |
| `unit-04.mp3` | Now the real storm. The first block is 0.4 inch, so it makes the same shape, 0.4 times as tall. |
| `unit-05.mp3` | The second block, 1.2 inches, starts half an hour later. Same shape, 1.2 times as tall, shifted over. |
| `unit-06.mp3` | And the third, 0.6 inch, another half hour on. |
| `unit-07.mp3` | The flow at the outlet is all of them added together, moment by moment. That sum is the storm hydrograph. Here it peaks at about 860 cubic feet per second. |
| `unit-08.mp3` | What if all 2.2 inches ran off in the first half hour? [pause 2 seconds] One block, 2.2 times the unit shape: a peak of about 1,060 cubic feet per second instead of 860. When the rain falls matters as much as how much falls. |
| `unit-09.mp3` | Your turn. Drag the yellow dot at the bottom of the middle block to change how much runs off in it. |
| `unit-10.mp3` | Real unit hydrographs are curved, and the blocks are much shorter, but the idea is exactly this: scale, shift and add. HEC-HMS does that arithmetic for every block of the design storm. |

### Chapter 10: The watershed as a slow drain (recorded)

| File | What to say |
| --- | --- |
| `clark-01.mp3` | Here is a watershed, one square mile, with its outlet at the bottom. One inch of runoff lands on all of it at once. |
| `clark-02.mp3` | Draw lines joining the places that are the same travel time from the outlet. The water between two neighbouring lines arrives together. |
| `clark-03.mp3` | Measure the area between each pair of lines and you know how much water arrives in each moment. Water arrives in the order it is far away, over the two-hour time of concentration. |
| `clark-04.mp3` | If the watershed were a set of smooth pipes, that would be the flood. But real ground holds water in soil, ponds and channels and lets it go slowly. Clark pictures all of that as one reservoir. |
| `clark-05.mp3` | A reservoir like that lets water out in proportion to what it holds. Storage equals R times outflow, where R, the storage coefficient, is measured in hours. |
| `clark-06.mp3` | Send the arriving water through the reservoir, a quarter hour at a time. The flood comes out lower and later: a peak of about 240 cubic feet per second. That is the Clark unit hydrograph. |
| `clark-07.mp3` | What if the ground stores less water? [pause 2 seconds] Cut R from an hour and a half to half an hour. The reservoir passes water on faster, so the peak climbs to about 380 cubic feet per second and arrives a quarter hour sooner. |
| `clark-08.mp3` | What if the travel time doubles? [pause 2 seconds] Back to an R of an hour and a half, but a four-hour time of concentration. The arrivals spread out, so the peak falls to about 170 cubic feet per second. |
| `clark-09.mp3` | Your turn. Drag the yellow dot on the reservoir up for more storage, down for less. |
| `clark-10.mp3` | So Clark needs just two numbers for a watershed: the time of concentration and R. The guide's hydrograph topic says where they come from, and HEC-HMS does this arithmetic for the whole storm. |

### Chapter 11: Borrowing from gauged streams (recorded)

| File | What to say |
| --- | --- |
| `regress-01.mp3` | Some streams have gauges that have measured their floods for decades. Each dot is one of them: its drainage area, and the 100-year flood worked out from its record. |
| `regress-02.mp3` | On scales that grow by tens, the dots fall roughly along a straight line. Bigger watersheds, bigger floods. |
| `regress-03.mp3` | Your stream has no gauge. Find its area on the line and read off the flood. That is all a regression equation is. |
| `regress-04.mp3` | A straight line on these scales is a power law: Q equals a times A to the power b. The real Texas equations add things like rainfall and slope. These two numbers are made up. |
| `regress-05.mp3` | With a of 300 and b of 0.6, a ten square mile watershed gives about 1,190 cubic feet per second. |
| `regress-06.mp3` | What if the watershed is twice as big? [pause 2 seconds] Twice the area, but only about 1.5 times the flood: 1,810 cubic feet per second. Floods grow more slowly than area, because bigger watersheds store more water and are rarely soaked everywhere at once. |
| `regress-07.mp3` | The dots do not sit on the line. That scatter is the uncertainty, and it is why the answer is an estimate with a range around it, not a measurement. |
| `regress-08.mp3` | And the line only knows the streams that built it. Far outside their sizes, or on a stream that has since been paved over or dammed, it can be badly wrong. |
| `regress-09.mp3` | Your turn. Drag the yellow dot along the line to try other drainage areas. |
| `regress-10.mp3` | When a stream has a long gauge record of its own, an analysis of that record is often preferred. USGS StreamStats applies the published Texas equations for you, and the guide's regression topic covers both. |

### Chapter 12: Where gutter water goes (recorded)

| File | What to say |
| --- | --- |
| `gutter-01.mp3` | Rain lands on the pavement. The road is tipped a little toward the curb, so the water runs sideways. |
| `gutter-02.mp3` | At the curb it turns and runs down the gutter, and it piles into a thin wedge. Deep at the curb, feathering out to nothing on the road. |
| `gutter-03.mp3` | How far that wedge reaches onto the road is called the spread. Drivers feel spread, not depth. So spread is what the design limits. |
| `gutter-04.mp3` | More flow or a rougher gutter makes the wedge wider. A road tipped harder sideways, or running steeper downhill, keeps it narrow. |
| `gutter-05.mp3` | Written out, that is the gutter flow equation. The same four things, in the same places. |
| `gutter-06.mp3` | What if a bigger storm doubles the flow? [pause 2 seconds] The wedge does not double, because it gets deeper as it gets wider. But here it still crosses the limit. This gutter needs relief sooner. |
| `gutter-07.mp3` | Relief is an inlet. Look down on the gutter from above. Water runs left to right along the curb, toward an opening. |
| `gutter-08.mp3` | On a slope the opening rarely gets it all. Fast water shoots past the end. What it misses is called bypass, and it becomes the next inlet's problem. |
| `gutter-09.mp3` | What if the inlet is twice as long? [pause 2 seconds] A 20 foot opening gives the water twice as long to turn in. Almost all of it is caught. |
| `gutter-10.mp3` | Your turn. In the top drawing, drag the yellow dot at the edge of the water. More flow, more spread, more bypass. |
| `gutter-11.mp3` | That is inlet design: place inlets so the spread stays inside its limit, and account for every bit of bypass at the next one down. |

### Chapter 13: The low point (recorded)

| File | What to say |
| --- | --- |
| `sag-01.mp3` | A road dips to a low point, called a sag. Water runs down the gutter from both directions and meets there. |
| `sag-02.mp3` | There is no downhill left to go, so it ponds. The pond deepens until it pushes water into the inlet as fast as water arrives. |
| `sag-03.mp3` | At a shallow depth the inlet opening works like a weir: water spills over its edge, and the deeper the pond, the faster it spills. |
| `sag-04.mp3` | So the flow the inlet takes is set by the length of its opening, L, and the depth, d: three times L times d to the power one and a half. |
| `sag-05.mp3` | Turn it around for the depth. Six cubic feet per second into a 10 foot inlet ponds about 4 inches deep. |
| `sag-06.mp3` | Now look across the road. With the pavement tipped 2 percent toward the curb, 0.34 feet of depth reaches 17 feet out into the lanes. |
| `sag-07.mp3` | What if the inlet is half clogged with debris? [pause 2 seconds] Only 5 feet of opening works. The pond rises to 0.54 feet, and the spread to 27 feet. That is why sag inlets are sized with room to spare, and often get flanking inlets a little uphill on each side. |
| `sag-08.mp3` | What if the inlet is 15 feet long instead? [pause 2 seconds] More edge to spill over. The pond drops to about 3 inches and the spread to 13 feet. |
| `sag-09.mp3` | Your turn. Drag the yellow dot on the pond up and down. You are asking how much flow it would take to pond this deep. |
| `sag-10.mp3` | Deep ponds behave differently: once the opening is drowned it works like an orifice instead of a weir. The guide covers both, and why a sag is designed for a bigger storm than inlets on a slope. |

### Chapter 14: The line water climbs to (recorded)

| File | What to say |
| --- | --- |
| `pipe-01.mp3` | A storm drain is a row of pipes joining manholes, each one a little lower, ending at an outfall into a creek. |
| `pipe-02.mp3` | In a big storm the pipes run full. Now the water is being pushed through, and the pipe wall takes a little of that push away every foot. |
| `pipe-03.mp3` | So where does the water stand? Start at the one place you know: the outfall. The creek level there is called the tailwater. |
| `pipe-04.mp3` | Now walk upstream. Each run of pipe costs some height. Mark the level at each manhole and join the marks. That line is the hydraulic grade line: how high water would stand in each manhole. |
| `pipe-05.mp3` | The height each run costs is its friction slope times its length. |
| `pipe-06.mp3` | And the friction slope is the flow over the pipe's carrying ability, K, squared. Squared matters. Twice the flow costs four times the height. |
| `pipe-07.mp3` | One rule matters most. The line has to stay below the street. If it climbs past a manhole rim, water comes out of the lid. |
| `pipe-08.mp3` | What if the flow goes from 10 to 15 cubic feet per second? [pause 2 seconds] Half again the flow, but more than double the loss in every run. The line tilts up and the upstream manhole is nearly at its rim. |
| `pipe-09.mp3` | What if the creek is in flood at the same time? [pause 2 seconds] The whole line lifts with the tailwater. Nothing about the pipes changed, and two manholes are now pushing water into the street. |
| `pipe-10.mp3` | Your turn. Drag the yellow dot at the creek up and down and watch the whole system answer. |
| `pipe-11.mp3` | That is why the guide has you start at the outfall and work upstream, and why the tailwater you assume matters so much. Real designs also add a small loss at every manhole, which this picture leaves out. |

### Chapter 15: Where the pipe ends (recorded)

| File | What to say |
| --- | --- |
| `riprap-01.mp3` | A storm drain pipe ends at a ditch. Everything the pipe collected comes out here, and it comes out fast. |
| `riprap-02.mp3` | Bare ground cannot take that. The jet digs a scour hole, and the hole grows back toward the pipe until it undermines the end of it. |
| `riprap-03.mp3` | The usual fix is a pad of rock, called riprap, with stones too heavy for the water to move. |
| `riprap-04.mp3` | How heavy? That depends on how hard the jet hits: more flow out of a smaller pipe means a faster jet and bigger stones. |
| `riprap-05.mp3` | The federal outlet guidance, HEC-14, gives the median stone size, D 50, from the flow, the pipe size and the water depth below the outlet, called the tailwater. |
| `riprap-06.mp3` | For 40 cubic feet per second out of a 3 foot pipe, with shallow water below it, the median stone is about 6 inches. |
| `riprap-07.mp3` | What if the flow doubles? [pause 2 seconds] The stone grows faster than the flow. Twice the flow needs stones about two and a half times bigger: almost 16 inches. |
| `riprap-08.mp3` | What if deeper water sits below the outlet? [pause 2 seconds] Back to 40 cubic feet per second. Tailwater as deep as the pipe cushions the jet, and the stone needed drops to about 2 and a half inches, so the smallest class of riprap will do. |
| `riprap-09.mp3` | Your turn. Drag the yellow dot at the tip of the jet to change how fast the water leaves the pipe. |
| `riprap-10.mp3` | The same guidance turns the stone size into a riprap class, and the class gives the pad's length and thickness. The guide's outfall topic walks through it, along with what to check downstream. |

### Chapter 16: Holding water back (recorded)

| File | What to say |
| --- | --- |
| `pond-01.mp3` | Here is the flow leaving a field during a storm. It rises slowly, peaks, and drains away. |
| `pond-02.mp3` | Pave the field. The same storm now runs off sooner and peaks much higher. |
| `pond-03.mp3` | The creek downstream, and the neighbors on it, were only ever sized for the old peak. That old peak becomes the limit. |
| `pond-04.mp3` | So we catch the runoff in a pond and let it out no faster than the limit. |
| `pond-05.mp3` | While more comes in than goes out, the pond fills. Everything between the two curves has to sit somewhere for a while. That area is the storage volume. |
| `pond-06.mp3` | Storage equals the area between the curves. |
| `pond-07.mp3` | With straight line curves that area is a triangle. Half of the storm duration, times the gap between the peak in and the peak out. |
| `pond-08.mp3` | For this storm: half of 3,600 seconds times 30 cubic feet per second. That is 54,000 cubic feet. |
| `pond-09.mp3` | What if the limit downstream is tighter? [pause 2 seconds] Drop the allowed outflow from 50 to 30 and the gap opens up. The pond has to hold 90,000 cubic feet. A tighter limit always costs land. |
| `pond-10.mp3` | What enforces the limit is the outlet: an opening small enough that even a full pond can only push the allowed flow through it. |
| `pond-11.mp3` | Your turn. Drag the yellow dot on the red limit line and watch the pond. |
| `pond-12.mp3` | This triangle gives a first size for laying out the site. The final design sends the whole storm through the pond step by step to confirm it. |

### Chapter 17: Step by step through time (recorded)

| File | What to say |
| --- | --- |
| `route-01.mp3` | A storm's runoff arrives at a pond. Here is the inflow over four hours: it climbs to 100 cubic feet per second in half an hour, then tails off. |
| `route-02.mp3` | At the bottom of the pond is an outlet pipe. How much it lets out depends only on how deep the water stands over it. |
| `route-03.mp3` | So go a small step at a time. In each step, what comes in minus what goes out is what stays, and the pond rises by that much. |
| `route-04.mp3` | Inflow minus outflow, times the step, is the change in storage. That one line of bookkeeping is called routing. |
| `route-05.mp3` | As the pond rises, the outlet pushes harder, so the outflow keeps climbing while the inflow is already falling. |
| `route-06.mp3` | The pond fills for as long as more comes in than goes out. The highest water, and the biggest outflow, come at the moment the two curves cross: 24 cubic feet per second, less than a quarter of the peak coming in. |
| `route-07.mp3` | After that the pond drains slowly, long after the storm has passed. |
| `route-08.mp3` | What if the outlet opening is half again as big? [pause 2 seconds] More water gets out early, so the pond rises less, to about 5.3 feet instead of 6.2, and lets out more at its peak: 33 cubic feet per second. A pond trades depth for outflow. |
| `route-09.mp3` | Your turn. Drag the yellow dot on the outlet to change its size, and watch the outflow curve and the highest water. |
| `route-10.mp3` | Detention ponds are checked exactly this way. SWMM does the same bookkeeping for every pipe, manhole and pond in a network at once, which is how it shows flooding that rises and falls through a storm. |

### Chapter 18: When gravity cannot help (recorded)

| File | What to say |
| --- | --- |
| `pump-01.mp3` | An underpass dips below everything around it. Water that collects there has no downhill way out, so it has to be pumped up and away. |
| `pump-02.mp3` | The water drains into a pit called the wet well. A float switch starts the pump when the water reaches the top mark, and stops it at the bottom mark. |
| `pump-03.mp3` | While the pump is off, the well fills at the inflow rate. While it runs, the well empties at the pump rate minus the inflow. Off, on, off, on. |
| `pump-04.mp3` | Every start wears the motor, so the pump maker sets the shortest time allowed between starts. That is the cycle time. |
| `pump-05.mp3` | One cycle is the time to fill plus the time to empty: the volume between the marks over the inflow, plus the volume over the pump rate minus the inflow. |
| `pump-06.mp3` | Which inflow gives the shortest cycle? Exactly half the pump rate, when filling and emptying take the same time. |
| `pump-07.mp3` | At that worst case the cycle is four times the volume over the pump rate. So the volume between the marks must be at least the cycle time times the pump rate, over four. For a 30 cubic feet per second pump and a 10 minute cycle, that is 4,500 cubic feet. |
| `pump-08.mp3` | What if far less water is coming in? [pause 2 seconds] With 5 cubic feet per second arriving, the well takes 15 minutes to fill and 3 to empty: an 18 minute cycle, easy on the motor. |
| `pump-09.mp3` | Your turn. Drag the yellow dot on the inflow up and down. The cycle never gets shorter than it does at half the pump rate. |
| `pump-10.mp3` | Real stations have several pumps that start one after another, and the cycle time comes from the manufacturer. The guide's pump station topic covers the design storm and the rest of the layout. |

### Chapter 19: A hole through a dam (recorded)

| File | What to say |
| --- | --- |
| `culvert-01.mp3` | A road across a creek is a dam we built ourselves. The culvert is the hole we left in it. |
| `culvert-02.mp3` | Send the creek at it. A small flow slips through without noticing. |
| `culvert-03.mp3` | A big flow cannot get through as fast as it arrives. So it backs up, deeper and deeper, until the pool pushes hard enough to force it through. That depth is the headwater. |
| `culvert-04.mp3` | Think of the opening as a hole in the side of a tank. What comes out is the size of the hole times the speed of the jet. |
| `culvert-05.mp3` | The jet speed comes from h, the height of the pool above the middle of the opening. The 0.5 is the squeeze as water crowds through a square edge. |
| `culvert-06.mp3` | Turn it around and it tells you how high the pool must rise for a given flow. Notice the flow is squared, just like in the pipe. |
| `culvert-07.mp3` | The pool has to stay below whatever it could hurt. Here that is the road, nine feet up. |
| `culvert-08.mp3` | What if the storm is half again as big? [pause 2 seconds] Three hundred instead of two hundred. The pool would need to be over eleven feet deep. The road is at nine. Water goes over the top. |
| `culvert-09.mp3` | What if the box is 6 feet instead of 5? [pause 2 seconds] One foot taller and wider. The same three hundred now passes with the pool near seven feet, safely under the road. |
| `culvert-10.mp3` | Now look at the other end. Everything that squeezed through comes out fast. That is why the outlet gets checked for erosion as well. |
| `culvert-11.mp3` | Your turn. Drag the yellow dot on the pool. You are asking: how much flow would it take to back water up this high? |
| `culvert-12.mp3` | This is the simplest picture, where the entrance is the bottleneck. Long, flat or drowned culverts can be held back from the outlet end instead. HY-8 checks both and uses whichever is higher. |

### Chapter 20: When the outlet is in charge (recorded)

| File | What to say |
| --- | --- |
| `outlet-01.mp3` | In the culvert chapter the entrance was the bottleneck. Sometimes the trouble is at the other end. |
| `outlet-02.mp3` | Here is the same kind of box from the side: six feet square, a hundred feet long, falling one foot from end to end. |
| `outlet-03.mp3` | Now the creek below is high. Its water stands seven feet deep at the outlet, over the top of the box, and the whole barrel runs full. |
| `outlet-04.mp3` | Water still has to get out. So the pool upstream must stand higher than the tailwater by everything the trip costs. |
| `outlet-05.mp3` | The trip costs three things, each a share of the velocity head, V squared over 2g: squeezing in at the entrance, rubbing along the barrel, and the speed thrown away at the exit. |
| `outlet-06.mp3` | Here that adds up to almost two feet. Seven feet of tailwater, plus the losses, minus the one foot the barrel falls, puts the pool near 7.9 feet. |
| `outlet-07.mp3` | The entrance alone would only need about 7.3 feet. The pool has to satisfy both ends, so the higher answer wins. This culvert is in outlet control. |
| `outlet-08.mp3` | What if the creek below is a foot lower? [pause 2 seconds] With six feet of tailwater the outlet only asks for about 6.9 feet. Now the entrance is the higher of the two, and the culvert is back in inlet control. |
| `outlet-09.mp3` | What if the barrel is corrugated metal instead of concrete? [pause 2 seconds] Back to seven feet of tailwater. The rough walls double the roughness, the rubbing loss grows four times, and the pool climbs to about 8.7 feet. |
| `outlet-10.mp3` | Your turn. Drag the yellow dot on the downstream water and watch which end takes over. |
| `outlet-11.mp3` | HY-8 does exactly this for every flow: it works out the inlet answer and the outlet answer, then reports the higher. That is why a culvert report always says which control governs. |

### Chapter 21: Squeezing a river (recorded)

| File | What to say |
| --- | --- |
| `bridge-01.mp3` | A river in flood does not stay in its channel. It spreads across the whole floodplain: here about 4,000 square feet of moving water. |
| `bridge-02.mp3` | Spread that wide, it moves slowly. Twelve thousand cubic feet per second through 4,000 square feet is 3 feet per second. |
| `bridge-03.mp3` | Now build the road. Its embankment blocks most of the floodplain and leaves a bridge opening with half the area. |
| `bridge-04.mp3` | The same water has to pass through half the room, so it must go twice as fast: 6 feet per second. |
| `bridge-05.mp3` | Speeding up takes energy. The energy tied up in speed is the velocity head, V squared over 2g: about 0.14 feet at 3 feet per second, and 0.56 feet at 6. |
| `bridge-06.mp3` | The only place the river can find that energy is height. So the water piles up upstream of the bridge, by roughly the difference: about 0.4 feet. |
| `bridge-07.mp3` | What if the bridge is longer? [pause 2 seconds] Open it to 3,000 square feet. The water only speeds up to 4 feet per second, and the rise drops to about a tenth of a foot. |
| `bridge-08.mp3` | What if the flood is bigger? [pause 2 seconds] Back to the short bridge, with 18,000 cubic feet per second. Speeds grow by half, velocity heads more than double, and the rise nears a foot. |
| `bridge-09.mp3` | The bridge itself has to stay clear of that higher water, with extra room for floating drift. That space under the beams is the freeboard. |
| `bridge-10.mp3` | Your turn. Drag the yellow dot to make the bridge opening wider or narrower, and watch the water upstream. |
| `bridge-11.mp3` | This is only a feel for the size of the answer. Real backwater adds the losses as the flow squeezes in and spreads out again, which is why bridges are modeled in HEC-RAS. |

### Chapter 22: The river digs back (recorded)

| File | What to say |
| --- | --- |
| `scour-01.mp3` | In the bridge chapter, the flood had to speed up to squeeze through the opening. Now look at what that fast water does to the ground beneath it. |
| `scour-02.mp3` | This is the opening seen from downstream: 200 feet wide, water 10 feet deep, carrying 12,000 cubic feet per second. That is 6 feet per second. |
| `scour-03.mp3` | The riverbed is coarse sand, which starts to move at about 3 feet per second. Faster than that, the water picks it up and carries it away. |
| `scour-04.mp3` | So the water digs. And as the hole gets deeper, the same flow passes through more area, so it slows down. |
| `scour-05.mp3` | Each foot of the opening carries the flow divided by the width: 60 cubic feet per second. Depth times speed has to equal that. |
| `scour-06.mp3` | Digging stops when the speed has dropped to what the bed can stand. So 60 divided by 3 gives 20 feet of depth: the bed drops 10 feet. |
| `scour-07.mp3` | What if the bridge is longer? [pause 2 seconds] Make the opening 300 feet. Each foot carries only 40 cubic feet per second, the water needs about 13 feet of depth, and the bed drops only about 3 feet. |
| `scour-08.mp3` | What if the bed is gravel? [pause 2 seconds] Back to 200 feet, on a gravel bed that holds until 5 feet per second. Sixty divided by 5 is 12 feet, so the bed drops only 2 feet. |
| `scour-09.mp3` | Back on sand. The foundations have to reach well below the bottom of that hole, or the bridge ends up standing on nothing. |
| `scour-10.mp3` | Your turn. Drag the yellow dot on the right abutment to make the opening wider or narrower. |
| `scour-11.mp3` | This is the core idea of contraction scour. HEC-18 builds on it with the real grain size and with sand carried in from upstream, then adds the scour around each pier and abutment. |

### Chapter 23: One section at a time (recorded)

| File | What to say |
| --- | --- |
| `step-01.mp3` | A creek carries a steady flood flow down a long, gentle reach. Far from anything else, it settles at one depth, the normal depth from the ditch chapter. |
| `step-02.mp3` | But at its lower end it meets a river that is already high. The river holds the water 9 feet deep at the mouth of the creek. |
| `step-03.mp3` | Between the two, the water surface bends. To find its shape, cut the creek into cross sections, here every 250 feet, and work upstream one gap at a time. |
| `step-04.mp3` | Across each gap the energy must balance: the energy upstream equals the energy downstream plus what friction took on the way. |
| `step-05.mp3` | Energy here is the water surface plus the velocity head. Guess the upstream level, check the balance, adjust, and repeat until it closes. That is the standard step method. |
| `step-06.mp3` | Step after step, the profile builds upstream from the river. |
| `step-07.mp3` | Watch how it ends. The deep water near the river slowly gives way, and far upstream the creek is back near its normal depth. This curve is a backwater curve. |
| `step-08.mp3` | What if the river is two feet lower? [pause 2 seconds] Start at 7 feet instead of 9. Near the river the two answers differ by the full two feet, but 4,000 feet upstream they differ by only about a tenth of a foot. |
| `step-09.mp3` | Your turn. Drag the yellow dot at the river end and watch how far upstream the change reaches. |
| `step-10.mp3` | This is why a HEC-RAS model starts well downstream of the bridge or culvert you care about. Even if the starting level is a guess, the error fades before the steps reach your structure. |

### Chapter 24: When water picks its own path (recorded)

| File | What to say |
| --- | --- |
| `split-01.mp3` | A flood reaches a fork. One way is the main channel. The other is a low path across the floodplain, around the far side of a rise. |
| `split-02.mp3` | Both routes leave the same pool and arrive at the same pool. So whichever way a drop of water goes, it loses the same height on the way. |
| `split-03.mp3` | How much a route can carry, for a given slope, is its conveyance, K. Manning's equation builds it from the route's area, depth and roughness. Here the channel has twice the conveyance of the low path. |
| `split-04.mp3` | Flow along each route is its conveyance times the square root of the water surface slope: the drop divided by the length. |
| `split-05.mp3` | Same drop and same length, so the flow splits in proportion to K. The channel takes two thirds, about 6,700 cubic feet per second, and the low path takes the rest. |
| `split-06.mp3` | The two must add up to the 10,000 arriving. That fixes the drop: about 1.1 feet over the 1,000 foot reach. |
| `split-07.mp3` | What if a new embankment blocks the low path? [pause 2 seconds] Everything must go down the channel. To push all 10,000 through it, the water upstream rises until the drop is 2.5 feet. |
| `split-08.mp3` | What if the low path carries as well as the channel? [pause 2 seconds] Take the embankment away and make the low path as good as the channel. The flow splits half and half, and the drop shrinks to about 0.6 feet. |
| `split-09.mp3` | Your turn. Drag the yellow dot along the low path to change how much it can carry. |
| `split-10.mp3` | A one-dimensional model has to be told this split in advance. A 2D model, such as HEC-RAS 2D, finds it by itself: it strikes this same balance between every pair of neighboring cells in its mesh. |

### Chapter 25: The floodway (recorded)

| File | What to say |
| --- | --- |
| `floodway-01.mp3` | A creek in a big flood spills over its banks and spreads across the floodplain on both sides. |
| `floodway-02.mp3` | The flood with a 1 percent chance in any year sets the base flood elevation. Here the water stands 11 feet deep in the channel, 3 feet over the floodplain. |
| `floodway-03.mp3` | The deep channel carries most of the flow. The shallow, brushy overbanks carry the rest, slowly. |
| `floodway-04.mp3` | Each part carries flow by Manning's equation, so the flood is the sum of the channel and the two overbanks, all at the same water level. |
| `floodway-05.mp3` | Now fill some of the floodplain from both sides. The water loses room, so it rises until the parts that are left can carry the same flood. |
| `floodway-06.mp3` | FEMA maps the floodway exactly this way: squeeze from both sides equally until the base flood rises by the allowed amount, usually one foot under the national flood insurance program. |
| `floodway-07.mp3` | What is left in the middle is the regulatory floodway. The strips outside it are the flood fringe, and filling them has already been counted in that one foot. |
| `floodway-08.mp3` | What if a road fill reaches into the floodway? [pause 2 seconds] The allowance is already used up by the fringe. Push in another 40 feet on each side and the flood rises again, past the line. That is why work in a floodway needs a no-rise study. |
| `floodway-09.mp3` | Your turn. Drag the yellow dot to move the edge of the fill, and watch the rise. |
| `floodway-10.mp3` | The guide's FEMA topic covers the rest: the flood zones on the map, when a no-rise study is needed, and when a map revision such as a CLOMR is required. |

### Chapter 26: Letting dirt fall out (recorded)

| File | What to say |
| --- | --- |
| `settle-01.mp3` | Muddy water running off a construction site flows into a sediment basin: a pond built to catch the soil before it reaches the creek. |
| `settle-02.mp3` | Inside, the water slows to a crawl and drifts from the inlet to the outlet. Every grain of soil it carries sinks as it drifts. |
| `settle-03.mp3` | Sand sinks fast and lands near the inlet. Fine silt sinks so slowly that it can ride all the way out the far end. |
| `settle-04.mp3` | A grain is caught if it reaches the bottom before the water reaches the outlet. So compare two times: the time to sink and the time to cross. |
| `settle-05.mp3` | The drift speed is the flow divided by the width times the depth. Put that in, and the depth shows up on both sides. It cancels. |
| `settle-06.mp3` | What is left: a grain is caught if it sinks faster than the flow divided by the surface area. Here that is 2 cubic feet per second over 1,000 square feet, 0.002 feet per second. This silt sinks at 0.0015, so it escapes. |
| `settle-07.mp3` | What if the basin is twice as deep? [pause 2 seconds] The water drifts at half the speed, but every grain has twice as far to fall. The silt still escapes, at exactly the same point in its fall. |
| `settle-08.mp3` | What if it is twice as long? [pause 2 seconds] Back to 2 feet deep, but 100 feet long. The surface area doubles, the cutoff halves to 0.001, and now the silt settles before the outlet. |
| `settle-09.mp3` | Your turn. Drag the yellow dot at the outlet to make the basin longer or shorter. |
| `settle-10.mp3` | That is why sediment basins are sized by surface area. Depth still matters, as room for the mud that collects between cleanouts. And the finest clays hardly settle at all, so no basin catches everything. |
