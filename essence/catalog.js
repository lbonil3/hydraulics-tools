/* Essence of Hydraulics: the course list. One line per chapter, in the order they are watched.
   The chapter itself (its drawing and narration) lives in the ch-*.js file for its course.
   topic is the Drainage Design Guide topic the chapter belongs to (guide/content.js), so the
   guide can link to it. This file is small on purpose: the guide loads it to make those links. */
(function (root) {
  'use strict';
  var COURSES = [
    { id: 'basics', name: 'Foundations', blurb: 'Risk, friction, energy and the two kinds of flow. Everything else is built on these.' },
    { id: 'hydro', name: 'From rain to runoff', blurb: 'How much water arrives, and when: the Rational method, rainfall curves, hydrographs and regression.' },
    { id: 'road', name: 'Water on and under the road', blurb: 'Gutters, inlets, storm drains, outfalls, ponds and pump stations.' },
    { id: 'cross', name: 'Crossings and streams', blurb: 'Culverts, bridges, scour and river models in one and two directions.' },
    { id: 'flood', name: 'Floodplains and construction', blurb: 'The FEMA floodway and keeping sediment on site.' }
  ];
  var CHAPTERS = [
    { id: 'odds', course: 'basics', topic: 'criteria', title: 'What "100-year" really means', blurb: 'A design storm is a chance each year, not a date. Over the life of a road the odds add up.' },
    { id: 'ditch', course: 'basics', topic: 'ditches', title: 'Why steeper is faster', blurb: 'A ditch is a tug of war between gravity and friction. Manning\'s equation is the score.' },
    { id: 'energy', course: 'basics', topic: 'basics', title: 'Three heights that add up', blurb: 'Elevation, depth and speed are one budget of energy. Squeeze the flow and watch the water surface dip.' },
    { id: 'critical', course: 'basics', topic: 'basics', title: 'Calm or rushing', blurb: 'The same flow can run deep and slow or shallow and fast. Critical depth is the line between them.' },

    { id: 'rain', course: 'hydro', topic: 'rational', title: 'From one raindrop to a peak flow', blurb: 'Why the biggest flow at an outlet is just rain rate times area, trimmed by what soaks in.' },
    { id: 'idf', course: 'hydro', topic: 'rainfall', title: 'Short storms hit harder', blurb: 'Why the rain rate falls as the storm gets longer, and why you read it at the time of concentration.' },
    { id: 'tc', course: 'hydro', topic: 'rational', title: 'The longest trip', blurb: 'Time of concentration is a slow walk across the ground plus a quick ride down the channel.' },
    { id: 'cn', course: 'hydro', topic: 'hydrograph', title: 'How much rain runs off', blurb: 'The ground takes the first bite, then less and less. The curve number says how hungry it is.' },
    { id: 'unit', course: 'hydro', topic: 'hydrograph', title: 'Adding up the storm', blurb: 'One inch of runoff makes one shape of flood. A whole storm is those shapes, stacked and added.' },
    { id: 'clark', course: 'hydro', topic: 'hydrograph', title: 'The watershed as a slow drain', blurb: 'The Clark method: water arrives in the order it is far away, then a reservoir smooths it out.' },
    { id: 'regress', course: 'hydro', topic: 'regression', title: 'Borrowing from gauged streams', blurb: 'When there is no model, a line through many measured streams gives the flow for yours.' },

    { id: 'gutter', course: 'road', topic: 'inlets', title: 'Where gutter water goes', blurb: 'How a thin wedge of water spreads across a lane, and why a curb inlet rarely catches it all.' },
    { id: 'sag', course: 'road', topic: 'inlets', title: 'The low point', blurb: 'At a sag, water has nowhere else to go. It ponds until it is deep enough to push itself into the inlet.' },
    { id: 'pipe', course: 'road', topic: 'storm-drain', title: 'The line water climbs to', blurb: 'What the hydraulic grade line is, why it is built from the outfall upstream, and how it floods a street.' },
    { id: 'riprap', course: 'road', topic: 'outfalls', title: 'Where the pipe ends', blurb: 'Fast water leaving a pipe digs a hole. Stone big enough to stay put is the answer.' },
    { id: 'pond', course: 'road', topic: 'detention', title: 'Holding water back', blurb: 'Why paving makes peaks bigger, and how the size of a pond falls out of the gap between two curves.' },
    { id: 'route', course: 'road', topic: 'swmm', title: 'Step by step through time', blurb: 'Routing: what goes in, minus what goes out, is what stays. The idea behind ponds and SWMM.' },
    { id: 'pump', course: 'road', topic: 'pump', title: 'When gravity cannot help', blurb: 'A pump station turns on and off. The wet well is sized so it does not do that too often.' },

    { id: 'culvert', course: 'cross', topic: 'culverts', title: 'A hole through a dam', blurb: 'Why water backs up behind a culvert, what headwater is, and why the outlet end needs a look too.' },
    { id: 'outlet', course: 'cross', topic: 'culverts', title: 'When the outlet is in charge', blurb: 'Outlet control: start from the tailwater, add the losses through the barrel, and compare.' },
    { id: 'bridge', course: 'cross', topic: 'bridges', title: 'Squeezing a river', blurb: 'A bridge narrows the floodplain. The water speeds up through the gap and piles up behind it.' },
    { id: 'scour', course: 'cross', topic: 'bridges', title: 'The river digs back', blurb: 'Faster water under a bridge carries the bed away until the hole is deep enough to slow it down.' },
    { id: 'step', course: 'cross', topic: 'hecras-1d', title: 'One section at a time', blurb: 'How HEC-RAS finds a water surface: an energy balance from each cross section to the next, upstream.' },
    { id: 'split', course: 'cross', topic: 'hecras-2d', title: 'When water picks its own path', blurb: 'Two openings share a flood. A 2D model finds the split instead of making you guess it.' },

    { id: 'floodway', course: 'flood', topic: 'fema', title: 'The floodway', blurb: 'Fill the edges of a floodplain and the water rises. The floodway is the part you must leave open.' },
    { id: 'settle', course: 'flood', topic: 'swp3', title: 'Letting dirt fall out', blurb: 'A sediment basin works if a grain reaches the bottom before it reaches the outlet. Area matters, depth does not.' }
  ];
  var api = { courses: COURSES, chapters: CHAPTERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.EssenceCatalog = api;
})(typeof window !== 'undefined' ? window : globalThis);
