# Recording the narration for "Essence of hydraulics"

The guide plays a recorded MP3 for each step when the file exists in `guide/audio/essence/`. When a file is missing it falls back to the browser's own voice, so you can add recordings a chapter at a time.

## What to ask the voice tool for

- **Voice:** one calm, warm, unhurried narrator for every file. Low to medium pitch, soft delivery, like a patient teacher explaining at a whiteboard. Not an announcer, not a salesperson.
- **Pace:** slow and even, about 135 to 145 words a minute, with a clear breath between sentences.
- **Where the script says `[pause 2 seconds]`:** leave two seconds of silence. Do not read the words in brackets.
- **No music, no sound effects,** and about a quarter second of silence at the start and end of each file.
- **Format:** MP3, mono, 44.1 kHz, 96 to 128 kbps. One file per row, named exactly as shown (lower case).
- **Same voice and settings for all 68 files,** so the chapters sound alike.

## How to say a few things

- Single letters are read as letters: "Q equals C times i times A", "S", "n", "R", "h", "K".
- "HY-8" is "H Y eight". "0.35" is "zero point three five". "0.9" is "zero point nine". "0.5" is "zero point five".
- "3,600" is "thirty-six hundred". "54,000" is "fifty-four thousand". "90,000" is "ninety thousand".

## Prompt you can paste into the voice tool

> Read each line below as a separate MP3 file with the file name given. Use one calm, warm, unhurried narrator voice for all of them, at about 140 words a minute, with a short breath between sentences. Where a line contains [pause 2 seconds], leave two seconds of silence and do not read the bracket. No music or effects. Export MP3, mono, 44.1 kHz, 128 kbps.

Then paste the lines for one chapter at a time from the script below, or upload `narration.csv` from this folder if the tool takes a spreadsheet.

## Where the files go

Put all the MP3s in `guide/audio/essence/`. On GitHub: open that folder, choose **Add file**, then **Upload files**, drag the MP3s in, and press **Commit changes**. A minute or two later the live guide uses them. Nothing else needs to change.

## The script (68 files)

### Chapter 1: From one raindrop to a peak flow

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

### Chapter 2: Why steeper is faster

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

### Chapter 3: Where gutter water goes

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

### Chapter 4: The line water climbs to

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

### Chapter 5: A hole through a dam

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

### Chapter 6: Holding water back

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
