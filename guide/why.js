/* "Why this rule exists": one plain sentence or two of engineering reasoning beside a rule.
   These are the guide's own explanations, NOT text from a manual, and they add no requirement.
   Keys are topic id, then the rule's exact name in content.js. A note never states a number that
   is not already in the rule it explains (guide/test.js checks both). */
(function (root) {
  'use strict';
  var WHY = {
    overview: {
      'Design standards are minimums': 'A standard is the least the public should get. Building well above it spends money that another crossing may need more, so going higher takes a deliberate decision.',
      'Design for existing land use': 'You can measure what is on the ground today. Future growth is a forecast, and the people who build it are normally expected to deal with their own added runoff.',
      'No harm to others': 'A road is a long dam across the natural drainage. Whatever it does to the water lands on a neighbor, and the neighbor did not ask for the road.',
      'Variances are written down': 'Years later someone will ask why this spot is different. A written reason is the only answer that survives staff changes and a flood claim.',
      'Final report review': 'A second set of eyes before plans are final is cheap. Finding a wrong flow after letting means change orders.'
    },
    scoping: {
      'What preliminary design must cover': 'Models are only as good as what was seen and measured. High water marks, debris lines and neighbors\' stories are data no map has.',
      'Cross-drainage is set early': 'A culvert needs cover and a bridge needs clearance, so the water decides how high the road must be. Changing the profile late moves everything else.',
      'Data that must be documented': 'Two surveys on different datums can disagree by more than the freeboard. Recording the source lets a reviewer repeat your work.',
      'Third-party studies': 'An earlier study may already be the legal basis for the floodplain. Using it keeps your answer comparable with what the community regulates to.'
    },
    criteria: {
      'Freeway main lanes: culverts and bridges': 'The more traffic a road carries and the fewer ways around it, the rarer the flood that should be allowed to close it.',
      'Principal arterials: culverts and small bridges': 'These roads matter a great deal but usually have a detour, so a somewhat more frequent flood is tolerated in exchange for a smaller structure.',
      'Minor arterials and collectors, including frontage roads': 'Less traffic and more alternate routes mean a closure costs less, so the structure can be sized for a more common storm.',
      'Local roads and streets': 'Risk and cost vary so much from one local road to the next that a range lets the engineer fit the site.',
      'Off-system projects': 'A much bigger opening would send more water downstream than neighbors have ever seen. A smaller one would flood those upstream. Matching what is there changes nobody\'s risk.',
      'Storm drains on interstates and controlled-access main lanes': 'Water on a high-speed lane causes crashes, so these lanes are kept clear in a rarer storm than a city street would be.',
      'Storm drains on other highways and frontage roads': 'At lower speeds a little water in the outer lane is tolerable for a short time, and pipe sized for rare storms everywhere would cost far more than it saves.',
      'Places with no overflow relief': 'On a normal street, water the inlets miss runs on down the gutter. In a bathtub it has nowhere to go but up, and a car can be under water in minutes.',
      'Sag points': 'A low point collects everything every upstream inlet missed. It is the last chance to catch it, so it gets the rarer storm.',
      'Check flood': 'No one can afford pipe for the rarest storms. But you can decide where the extra water goes, and make sure it is a street and not a living room.',
      'Check flood tailwater': 'A drain can only empty into a creek that is lower than it. When the creek is in flood, the drain backs up or even runs backwards.'
    },
    basics: {
      'Manning constant': 'The equation was written in metric. The constant is only the unit conversion that makes the same formula work in feet.',
      'Subcritical flow': 'Slow, deep water can feel what is happening downstream, because a wave can travel upstream through it. So the downstream end sets the answer and you compute toward the upstream end.',
      'Avoid critical flow': 'Right at critical flow a tiny change in energy makes a big change in depth. The surface is wavy and unpredictable, so a design sitting there is fragile.',
      'Roughness range': 'n is a judgment call, and a small change moves the answer a lot. A value outside what has been observed is more likely a typing slip than a real channel.',
      'Subdividing cross sections': 'Deep channel water moves fast and shallow overbank water crawls. Averaging them as one section hides both and gives the wrong capacity.',
      'Conduit roughness': 'Smooth walls drag less, so the same pipe carries more. Corrugations trade capacity for strength and cost.',
      'Pressure flow': 'A full pipe has no free surface to rise, so extra push shows up as pressure. The grade line is where the surface would be if the pipe had a window.',
      'Friction loss': 'Every foot of wall takes a little energy. Longer or rougher runs take more, and bends, entrances and junctions each take their own bite.',
      'Steep or mild': 'This tells you which end is in charge. On a mild slope the downstream end controls the water. On a steep one the upstream end does.'
    },
    milestones: {
      'Preliminary design': 'Bridge length and culvert size drive right-of-way, profile and cost. Deciding them late means redoing roadway work that depended on them.',
      'Agreements': 'If someone else owns the pipe or channel you drain into, their consent and their limits are design inputs, not paperwork for the end.',
      'Environmental': 'A floodplain or waterway impact can change the alignment. Finding out during environmental review is far cheaper than during final plans.',
      'FPA timing': 'The local floodplain administrator keeps the community\'s flood records. Telling them before letting gives time to sort out a problem while the design can still change.'
    },
    'hydro-method': {
      'Rational method': 'It assumes the whole area is raining steadily and delivering at once. That is fair for a few blocks and wrong for a large basin where storms move and storage slows the water.',
      'Hydrograph method': 'A pond changes when the water arrives, not just how much. Only a method that keeps track of time can show that.',
      'Omega EM regression equations': 'They are curve fits to gaged streams. They work where your basin looks like the ones in the data and drift where it does not, which is why small basins need a second opinion.',
      'Regression limits': 'The gaged streams behind the equations were mostly undeveloped. Pavement changes runoff in a way the equations never saw.',
      'Stream gage statistics': 'A long record of what the stream actually did beats any estimate of what it should do. A short record can be fooled by a few odd years.',
      'Inside a FEMA flood zone': 'The mapped floodplain was built on those flows. Using different ones makes your results impossible to compare with the map the community enforces.'
    },
    rainfall: {
      'Source': 'Everyone using the same rainfall means two engineers on the same creek get comparable answers, and a reviewer knows where the numbers came from.',
      'Intensity equation': 'Short bursts are intense and long storms are gentler on average. The equation is that curve in a form you can compute for any duration.',
      'Shortest duration': 'The rainfall data get shaky for very short bursts, and tiny areas would otherwise be assigned unrealistically violent rain.',
      'Design storm for hydrographs': 'A long storm contains the short intense burst inside it, so one storm tests both small and large parts of the basin. Checking other lengths guards against a basin that responds differently.',
      'Time pattern of the storm': 'When in the storm the heavy rain falls changes the peak. A pattern built from local rainfall statistics fits Texas better than a borrowed national shape.',
      'Areal reduction': 'The heaviest rain in a storm covers a limited patch. A small basin can sit entirely under it. A large one cannot, so its average rain is less.'
    },
    rational: {
      'Area limit': 'The bigger the area, the less true it is that rain falls evenly on all of it for the whole travel time.',
      'Minimum duration': 'Below this the intensity curve shoots up and the data behind it are thin, so tiny areas would be badly over-designed.',
      'Sheet flow length': 'A thin sheet of water does not stay a sheet. Small bumps gather it into rivulets that move faster, so a long sheet flow path overstates the travel time.',
      'Kerby-Kirpich range': 'The equations were fitted to watersheds in this range. Outside it you are trusting a curve where nobody measured.',
      'Rural C': 'Runoff depends on slope, soil, cover and surface storage together. Adding a piece for each makes you look at all four.',
      'Frequency factor': 'A runoff share above one would mean more water leaving than rain falling. Keeping the option off avoids a setting that can quietly do that.'
    },
    hydrograph: {
      'Storm duration': 'The storm must last long enough for the whole basin to respond, or the model never sees the true peak.',
      'Rainfall pattern': 'The peak depends on how the rain is spread through the storm, so the pattern should come from local rainfall behaviour.',
      'Curve number range': 'The curve number folds soil and cover into one figure. Values beyond the practical range mean either open water or a mistake.',
      'Climatic adjustment of CN': 'Dry regions soak up more than the standard tables assume. The floor keeps the adjustment from erasing runoff altogether.',
      'Peak rate factor': 'This sets how peaky the basin response is. Flat, swampy ground and steep ground behave very differently, and the default suits only one kind.',
      'Time step': 'If the steps are too coarse the model steps right over the peak and reports a lower flow than really occurs.',
      'Clark unit hydrograph: what it models': 'A basin does two things to runoff: it takes time to deliver it, and its channels and low ground hold some back for a while. Keeping the two apart lets each be set from something you can estimate.',
      'Clark: what Tc and R do': 'Tc only says when the water shows up. R says how long the basin holds on to it, and holding water back is what lowers a peak.',
      'Clark: where R comes from': 'R cannot be measured off a map the way a flow path can. It has to come from basins nearby whose floods were actually recorded.',
      'Clark on a TxDOT job': 'Two sound transforms can give different peaks for the same basin. Agreeing the method first avoids redoing the hydrology after review.'
    },
    regression: {
      'Where regression is reliable': 'Most gaged streams are larger basins, so the fit is best where the data are.',
      'Small watersheds': 'Few small basins were gaged, so the equations are extrapolating there. A second method tells you whether to believe them.',
      'Impervious cover': 'The equations were built on undeveloped basins and know nothing about pavement.',
      'Gage records': 'Statistics of rare floods need many years. A short record may have missed, or happened to catch, an extreme one.',
      'Off-system crossings': 'When the goal is to match what exists, the exact flow matters less than treating existing and proposed the same way.'
    },
    inlets: {
      'Ponding: interstate and controlled-access main lanes': 'At highway speed a tire on water loses grip. Keeping half the lane dry leaves drivers a path.',
      'Ponding: major highways (two or more lanes each way)': 'With another lane beside it, traffic can shift over, so the outer lane may be given up for the few minutes the storm peaks.',
      'Ponding: minor highways': 'At low speed the need is simply to keep the road usable, so the test is whether a lane each way still gets through.',
      'Depth at the curb': 'Once water tops the curb it leaves the street and you no longer control where it goes: sidewalks, yards and buildings.',
      'Where inlets go first': 'These are the places where water crossing the road hurts most: where people walk, where cars turn, and where the cross slope flattens and water would sheet across the lanes.',
      'Must-capture locations': 'Anything missed here runs across a crosswalk, a ramp or an intersection, exactly where people and turning cars are.',
      'Bypass on grade': 'Catching the last bit takes a much longer inlet, so letting a little go is economical. But it does not vanish. Someone downstream has to be assigned to catch it.',
      'Sag slope': 'Right at the low point the grade is flat, so the gutter formula would give nonsense. Half the tangent grade is a workable stand-in for the slope the water actually sees approaching it.',
      'Sag clogging': 'Leaves and trash all end up at the low point, and a blocked sag inlet has no bypass. So it is sized as if part of it will not be working.',
      'Flanking inlets': 'They catch water before it reaches the low point and take over if the sag inlet clogs, which keeps the pond from spreading into the lanes.',
      'Gutter depression at curb inlets': 'A dip pulls water toward the opening and catches more. But a wheel dropping into a deep dip is a hazard, so the depth depends on whether traffic drives there.',
      'Combination inlets': 'A grate catches well until it clogs. A curb opening is hard to clog. Together one covers the other\'s weakness.',
      'Trench drains': 'A loose grate in a travel lane is a serious hazard, and a grate that is mostly bars does not let enough water in.'
    },
    'storm-drain': {
      'Minimum pipe size': 'Small pipes clog with the first branch or bottle and cannot be cleaned easily. A larger minimum buys reliability for little cost.',
      'Velocity': 'Too slow and sediment settles and chokes the pipe. Too fast and grit scours the pipe and joints and the outfall erodes.',
      'Maximum access hole spacing': 'Crews and cleaning equipment can only reach so far. Larger pipes can be entered or flushed over a longer run, so their holes can be farther apart.',
      'HGL above a cover': 'Water under pressure lifts a loose lid. An open access hole in a flooded street cannot be seen by drivers or people on foot.',
      'Junction angles': 'Water joining in roughly the same direction loses less energy than water forced to turn hard, and floating debris is less likely to lodge.',
      'Check flood': 'It shows what happens when the system is overwhelmed, so the overflow can be steered somewhere it does little damage.',
      'Design storm': 'A sag has no way to pass extra water along the gutter, so the system draining it is held to a rarer storm.',
      'Self-cleaning and clashes': 'A pipe that silts up loses capacity every year. And a drain drawn through a water main is found by the contractor, at the worst time.',
      'HGL target': 'If the grade line reaches the gutter, the inlet stops taking water and may push it back out. A margin covers what the calculation left out.'
    },
    ditches: {
      'Design storm': 'A ditch and the inlets and pipes it works with are one system. Sizing them for the same storm avoids one part failing long before the others.',
      'Safety': 'A ditch beside the road is something an errant car drives into. Its shape must let that car recover, which can matter more than hydraulic efficiency.',
      'Lining check': 'Moving water tugs on the bed. If it tugs harder than the lining can resist, the ditch erodes, deepens and eventually undermines the road.',
      'Grass permissible shear': 'Tall, dense grass lies over and shields the soil better than thin grass, so it can take a stronger pull.',
      'Other linings': 'Each lining holds the soil in a different way, so each has its own limit. Heavier protection costs more and is used only where grass will not hold.',
      'Freeboard': 'Calculated depth is a smooth-water idea. Waves, debris, sediment and bends all push the real surface higher.'
    },
    outfalls: {
      'Excessive outlet velocity': 'Water leaving a pipe is faster than the channel it enters was shaped for. Left alone it digs a hole that can work back under the structure.',
      'Protection options': 'The energy has to go somewhere. Each option either armors the bed against it or makes the water spend it in turbulence before it reaches bare soil.',
      'Effect on others': 'You are finished only where the river can no longer tell the project was built. Anything short of that leaves an impact unmeasured.',
      'Easements': 'If the water or the structure reaches past the right-of-way, the right to put it there has to be acquired, and that takes longer than design.',
      'Development draining to TxDOT': 'The roadside system was sized for the road and what already drains to it. Added runoff uses up capacity the road needs.'
    },
    detention: {
      'Policy': 'A pond costs land and upkeep. How much is justified depends on what is downstream to be harmed, which is different at every site.',
      'Method': 'Storage works by delaying water. Only a method that follows flow through time can show a delay.',
      'No adverse effect': 'A pond can lower one peak yet line its release up with another peak downstream. The check has to look past the outlet.',
      'Local rules': 'Whoever owns the system you discharge into sets the terms for using it.'
    },
    pump: {
      'Inlets for depressed roadways, main lanes': 'A depressed main lane is a bowl on a high-speed road. It fills fast and there is no shoulder to escape to, so it is designed for a rare storm.',
      'No overflow relief': 'With nowhere for excess to go, any shortfall in capacity becomes depth on the road.',
      'Avoid pump stations': 'Gravity never loses power or needs a mechanic. Pumps fail most often in the storm that needs them.',
      'Pump station documentation': 'A pump station is a machine. Whoever operates and later replaces it needs the curves and switch levels it was designed around.'
    },
    culverts: {
      'Allowable headwater': 'The pool behind a culvert rises until it pushes the flow through. If that level reaches the pavement, the road is closed in the very storm it was designed for.',
      '100-year headwater change': 'In the big flood, any extra depth upstream is extra water on someone\'s land. Keeping the change small keeps the road from making their flood worse.',
      'Watershed divides': 'If the pool rises above the low ridge between two basins, water spills into the neighbouring basin, which was never sized for it.',
      'Minimum velocity': 'Slow water drops its sediment. A culvert that silts up has less opening every year.',
      'Outlet velocity': 'A fast jet onto soil digs a scour hole at the outlet that can undermine the end of the culvert.',
      'Analysis': 'Culvert flow switches between several regimes. Charts are fine for a first size, but a program checks every regime and gives a repeatable record.',
      'Performance curve': 'One design point hides how the culvert behaves as flow rises: when it submerges, when the road overtops. The curve shows the whole story.',
      'Bridge-class culvert': 'At this size the structure and its effect on the stream are big enough to need the fuller analysis and inspection a bridge gets.',
      'Multiple barrels': 'Uneven barrels split flow unevenly and collect sediment in the slow ones. And every wall between barrels is a place for drift to catch.',
      'ORD is not the culvert calculator': 'Two programs giving different answers for the same culvert means one cannot be the record. The one FHWA maintains for the purpose is the reference.'
    },
    bridges: {
      'Low chord': 'Water against the beams loads the bridge sideways, traps drift and can lift the deck. The opening also stops working like an open channel.',
      'Freeboard': 'Floods carry trees. Clearance above the calculated surface lets drift pass and covers waves and the uncertainty in the flow.',
      'Off-system replacements': 'Raising or lowering the bridge changes how floods split between the opening and the road, which shifts risk onto different neighbors.',
      'Backwater': 'A bridge squeezes the flood, and the water rises upstream to get through. How much is acceptable depends on what is upstream to be flooded.',
      'Velocity': 'The stream bed is in balance with its natural speed. Faster water through the opening scours it. Slower water drops sediment.',
      'Skew and bents': 'A bent broadside to the current is a wide obstacle: more backwater, more drift caught and deeper scour. Lined up with the flow it is a thin one.',
      'Flow along the embankment': 'Floodplain water running along the fill to reach the opening speeds up as it gathers, and can erode the embankment and the abutment.',
      'Scour': 'Floods seldom push bridges over. They dig the bed out from under the foundations, and the hole often refills before anyone sees it.',
      'Hydraulic data sheet': 'It is the bridge\'s hydraulic record on one page, so the next engineer and inspector know what flood it was designed to pass.',
      'Coastal bridges': 'Surge and waves load a bridge differently from a river: water comes from the sea side, rises with the tide and hits the deck with waves.'
    },
    'hecras-1d': {
      'Updating old models': 'Changing programs changes the arithmetic a little. Showing the new model reproduces the old answers proves later differences come from the project, not the software.',
      'Corrected effective': 'If the starting model is wrong, comparing against it measures the error, not the project. Fixing it first, and saying so, keeps the comparison honest.',
      'No effective model available': 'Matching the published flood levels first shows your model stands in for the missing one before you change anything.',
      'Not using the FEMA model': 'The effective model is the community\'s agreed baseline. Leaving it needs a reason that a reviewer can weigh.',
      'Tie-in': 'A model that does not match at its ends has a false step in the water surface there, which can pass for, or hide, a project impact.',
      'Extent of comparison': 'The effect of a structure fades with distance. Stopping before the lines rejoin leaves part of the impact uncounted.',
      'Coefficients at structures': 'Water loses energy when it squeezes into an opening and more when it spreads back out. Abrupt changes lose more than gradual ones.',
      'Record the version': 'Someone reopening the model later needs to know which program produced the numbers on the plans.'
    },
    'hecras-2d': {
      'TxDOT position': 'A 2D model has many more choices to get wrong, and its pictures look convincing even when it is. Early advice saves a model nobody can accept.',
      'No harm still applies': 'A better model changes how well you see the impact, not the duty to avoid it.',
      'FEMA': 'The map was made with the effective model. A different kind of model gives different levels even with no project, so the regulator has to agree to the switch.'
    },
    swmm: {
      'When a hydrograph is required': 'Storage only shows up when you follow flow through time.',
      'Check flood': 'When pipes are full, water moves along streets, backs up from the outfall and returns later. A dynamic model follows that. A steady calculation cannot.',
      'Continuity': 'Water in must equal water out plus what is stored. If the model loses or invents water, its depths cannot be trusted.'
    },
    fema: {
      'When to notify': 'The administrator can only keep the community\'s flood records right if they hear about changes. Early notice leaves room to fix a conflict.',
      'What to send': 'With the models in hand the community can check the effect for itself and fold the project into its own records.',
      'Wording of the letter': 'Notice shares information. Asking for approval would hand a local office control of a state project that the rules do not give it.',
      'Zone A': 'A Zone A has no published flood level, so there is nothing to compare against until someone does the analysis.',
      'Zone AE with floodway': 'The floodway is the strip the community has promised to keep open to carry the flood. Filling any of it pushes water onto others.',
      'CLOMR timing': 'The review is outside your control and long. A project that needs one and starts late will miss its letting.',
      'Coastal zones': 'There the flood comes from the sea as surge and waves. A river model answers a different question.'
    },
    permits: {
      'Section 404': 'Fill in a stream or wetland changes water that belongs to everyone, so federal law asks for a look before it happens.',
      'Section 401': 'The state gets to confirm that a federally permitted discharge will not break its own water quality standards.',
      'Section 402 / TPDES': 'Bare soil on a construction site sheds mud into streams with every rain. Coverage ties the contractor to a plan to control it.',
      'Navigation coordination timing': 'Clearances for boats set bridge height and span. Learning them after the layout is fixed means starting the layout again.'
    },
    swp3: {
      'Who needs coverage': 'More disturbed ground means more sediment leaving, so the larger the site the more the permit asks.',
      'Layout sheets show': 'You cannot place controls without knowing where the water runs and where it leaves the site.',
      'Sediment basin trigger': 'When a lot of bare ground drains to one point, small controls are overwhelmed. A basin gives the mud time to settle.',
      'Timing in design': 'Erosion controls follow the drainage pattern. Until the drainage is designed, nobody knows where the water will concentrate.'
    },
    ord: {
      'Rational settings': 'These keep the software from scaling runoff up in a way the manual does not call for.',
      'Minimum tc': 'It keeps tiny inlet areas from being assigned an unrealistically intense burst of rain.',
      'Known issues (DU 10.12, April 2025)': 'Knowing where a tool is wrong is as useful as knowing how to run it. Each of these can put a wrong number on a sheet without any warning.'
    },
    plans: {
      'Hydraulic data sheets': 'It puts the flows, levels and assumptions for a structure where the builder, the inspector and the next designer will all find them.',
      'Storm drain sheets': 'The profile with its grade line shows at a glance whether water stays in the pipe, and the arrows stop a contractor guessing which way it runs.',
      'Rainfall exceptions': 'A reviewer assumes the standard rainfall. If you used something else, the numbers will not check unless you say so.'
    },
    report: {
      'Seal': 'One licensed person takes responsibility for the judgment in the report.',
      'Five key elements': 'Numbers alone do not explain a design. The assumptions and the history of the old structure are what let someone else judge it.',
      'Method choice': 'Two sound methods can differ a good deal. The reviewer needs to know why this one suits this basin.'
    },
    'review-comments': {
      'Who reviews': 'Reviewers at two levels catch different things: the district knows the site, the division knows what has gone wrong elsewhere.',
      'Standard comments exist': 'The same mistakes turn up on project after project. Reading the standard comments first lets you fix them before anyone has to write them.',
      'Variances': 'A written reason shows the departure was a decision and not an oversight.'
    },
    qaqc: {
      'District and division review': 'The designer is the person least able to see their own blind spots. An independent check before plans are final is the cheapest fix there is.',
      'Variances': 'A written reason shows the departure was a decision and not an oversight.'
    }
  };
  var n = 0, k; for (k in WHY) n += Object.keys(WHY[k]).length;
  var api = { why: WHY, count: n, get: function (topic, what) { return (WHY[topic] || {})[what] || null; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GuideWhy = api;
})(typeof window !== 'undefined' ? window : globalThis);
