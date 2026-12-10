/* Drainage Design Guide: the content.
   Everything the page shows lives here so it can be checked by guide/test.js.

   Where a number or rule comes from:
     src 'HDM'      TxDOT Hydraulic Design Manual (online edition, read Dec 2026)
     src 'PDP'      TxDOT Project Development Process Manual, Ch. 7 Sec. 7.7
     src 'TxDOT'    other TxDOT guidance (ORD workflow manual, H&H program update, district guidance)
     src 'Federal'  FHWA / FEMA / USACE / NOAA / EPA publications
     src 'State'    Texas state agency pages (TCEQ)
     src 'Practice' common engineering practice, NOT a TxDOT number: confirm with the district
   Do not add a TxDOT number here without a ref to the page it came from. */
(function (root) {
  'use strict';

  var HDM = 'https://www.txdot.gov/manuals/des/hyd/';
  var PDP = 'https://www.txdot.gov/manuals/des/pdp/';

  var REFS = {
    'hdm-org': { label: 'HDM Ch. 1: how the manual is organized', url: HDM + 'chapter-1--manual-introduction/section-1--about-this-manual/organization.html' },
    'hdm-notice': { label: 'HDM Manual Notice 2019-1 (Atlas 14, Bulletin 17C, coastal chapter)', url: HDM + 'manual-notice--2019-1.html' },
    'hdm-2-2': { label: 'HDM Ch. 2, Sec. 2: Federal laws, regulations and agencies', url: HDM + 'chapter-2--hydraulic-practices-and-governing-law/section-2--federal-laws--regulations--and-agencies.html' },
    'hdm-2-4': { label: 'HDM Ch. 2, Sec. 4: Policies, standard practices, requirements and guidance', url: HDM + 'chapter-2--hydraulic-practices-and-governing-law/section-4--policies--standard-practices--requireme.html' },
    'hdm-2-5': { label: 'HDM Ch. 2, Sec. 5: Roles and responsibilities', url: HDM + 'chapter-2--hydraulic-practices-and-governing-law/section-5--roles-and-responsibilities-for-hydrauli.html' },
    'hdm-3-4': { label: 'HDM Ch. 3, Sec. 4: Design activities by project phase', url: HDM + 'chapter-3--processes-and-procedures-in-txdot-hydro/section-4--design-activities-by-project-phase.html' },
    'hdm-3-5': { label: 'HDM Ch. 3, Sec. 5: Documentation and deliverables', url: HDM + 'chapter-3--processes-and-procedures-in-txdot-hydro/section-5--documentation-and-deliverables.html' },
    'hdm-3-5-key': { label: 'HDM Ch. 3, Sec. 5: Key elements of hydraulic documentation', url: HDM + 'chapter-3--processes-and-procedures-in-txdot-hydro/section-5--documentation-and-deliverables/key-elements-of-hydraulic-documentation.html' },
    'hdm-3-5-tables': { label: 'HDM Ch. 3, Sec. 5: Documentation reference tables (Tables 3-1 to 3-10)', url: HDM + 'chapter-3--processes-and-procedures-in-txdot-hydro/section-5--documentation-and-deliverables/documentation-reference-tables.html' },
    'hdm-3-5-sfha': { label: 'HDM Ch. 3, Sec. 5: Special documentation for projects crossing an SFHA', url: HDM + 'chapter-3--processes-and-procedures-in-txdot-hydro/section-5--documentation-and-deliverables/special-documentation-requirements-for-projects-cr.html' },
    'hdm-4-3': { label: 'HDM Ch. 4, Sec. 3: Hydrology policies and standards', url: HDM + 'chapter-4--hydrology/section-3--hydrology-policies-and-standards.html' },
    'hdm-4-6': { label: 'HDM Ch. 4, Sec. 6: Design flood and check flood standards (Table 4-2)', url: HDM + 'chapter-4--hydrology/section-6--design-flood-and-check-flood-standards.html' },
    'hdm-4-7': { label: 'HDM Ch. 4, Sec. 7: Selecting the method for calculating runoff', url: HDM + 'chapter-4--hydrology/section-7--selection-of-the-appropriate-method-for.html' },
    'hdm-4-10': { label: 'HDM Ch. 4, Sec. 10: Regression equations method', url: HDM + 'chapter-4--hydrology/section-10--regression-equations-method.html' },
    'hdm-4-11': { label: 'HDM Ch. 4, Sec. 11: Time of concentration', url: HDM + 'chapter-4--hydrology/section-11--time-of-concentration.html' },
    'hdm-4-12': { label: 'HDM Ch. 4, Sec. 12: Rational method', url: HDM + 'chapter-4--hydrology/section-12--rational-method.html' },
    'hdm-4-13': { label: 'HDM Ch. 4, Sec. 13: Hydrograph method', url: HDM + 'chapter-4--hydrology/section-13--hydrograph-method.html' },
    'hdm-5-4': { label: 'HDM Ch. 5, Sec. 4: TxDOT and the NFIP', url: HDM + 'chapter-5--nfip-design-of-floodplain-encroachments/section-4--txdot-and-the-nfip.html' },
    'hdm-5-5': { label: 'HDM Ch. 5, Sec. 5: Hydrologic and hydraulic studies', url: HDM + 'chapter-5--nfip-design-of-floodplain-encroachments/section-5--hydrologic-and-hydraulic-studies.html' },
    'hdm-5-6-fpa': { label: 'HDM Ch. 5, Sec. 6: FPA notification details', url: HDM + 'chapter-5--nfip-design-of-floodplain-encroachments/section-6--hydrologic-and-hydraulic-results/fpa-notification-details.html' },
    'hdm-5-6-clomr': { label: 'HDM Ch. 5, Sec. 6: CLOMR / LOMR', url: HDM + 'chapter-5--nfip-design-of-floodplain-encroachments/section-6--hydrologic-and-hydraulic-results/conditional-letter-of-map-revision--clomr--letter-.html' },
    'hdm-6-1': { label: 'HDM Ch. 6, Sec. 1: Open channel flow', url: HDM + 'chapter-6--hydraulic-principles/section-1--open-channel-flow.html' },
    'hdm-6-2': { label: 'HDM Ch. 6, Sec. 2: Flow in conduits', url: HDM + 'chapter-6--hydraulic-principles/section-2--flow-in-conduits.html' },
    'hdm-7-6': { label: 'HDM Ch. 7, Sec. 6: Channel analysis methods', url: HDM + 'chapter-7--channels/section-6--channel-analysis-methods.html' },
    'hdm-7': { label: 'HDM Ch. 7: Channels', url: HDM + 'chapter-7--channels.html' },
    'hdm-7-3': { label: 'HDM Ch. 7, Sec. 3: Roadside channel design', url: HDM + 'chapter-7--channels/section-3--roadside-channel-design.html' },
    'hdm-8-2': { label: 'HDM Ch. 8, Sec. 2: Culvert design considerations', url: HDM + 'chapter-8--culverts/section-2--design-considerations.html' },
    'hdm-8-2-proc': { label: 'HDM Ch. 8, Sec. 2: Design guidelines and procedure for culverts', url: HDM + 'chapter-8--culverts/section-2--design-considerations/design-guidelines-and-procedure-for-culverts.html' },
    'hdm-8-3': { label: 'HDM Ch. 8, Sec. 3: Hydraulic operation of culverts', url: HDM + 'chapter-8--culverts/section-3--hydraulic-operation-of-culverts.html' },
    'hdm-9': { label: 'HDM Ch. 9: Bridges', url: HDM + 'chapter-9--bridges.html' },
    'hdm-9-3': { label: 'HDM Ch. 9, Sec. 3: Bridge hydraulic considerations', url: HDM + 'chapter-9--bridges/section-3--bridge-hydraulic-considerations.html' },
    'hdm-9-4': { label: 'HDM Ch. 9, Sec. 4: Hydraulics of bridge openings', url: HDM + 'chapter-9--bridges/section-4--hydraulics-of-bridge-openings.html' },
    'hdm-9-4-2d': { label: 'HDM Ch. 9, Sec. 4: Two-dimensional techniques', url: HDM + 'chapter-9--bridges/section-4--hydraulics-of-bridge-openings/two-dimensional-techniques.html' },
    'hdm-10-2': { label: 'HDM Ch. 10, Sec. 2: Storm drain preliminary concept development', url: HDM + 'chapter-10--storm-drains/section-2--preliminary-concept-development.html' },
    'hdm-10-3': { label: 'HDM Ch. 10, Sec. 3: Runoff', url: HDM + 'chapter-10--storm-drains/section-3--runoff.html' },
    'hdm-10-4': { label: 'HDM Ch. 10, Sec. 4: Pavement drainage', url: HDM + 'chapter-10--storm-drains/section-4--pavement-drainage.html' },
    'hdm-10-4-pond': { label: 'HDM Ch. 10, Sec. 4: Ponding', url: HDM + 'chapter-10--storm-drains/section-4--pavement-drainage/ponding.html' },
    'hdm-10-5': { label: 'HDM Ch. 10, Sec. 5: Storm drain inlets', url: HDM + 'chapter-10--storm-drains/section-5--storm-drain-inlets.html' },
    'hdm-10-6': { label: 'HDM Ch. 10, Sec. 6: Gutter and inlet equations', url: HDM + 'chapter-10--storm-drains/section-6--gutter-and-inlet-equations.html' },
    'hdm-10-7': { label: 'HDM Ch. 10, Sec. 7: Conduit systems', url: HDM + 'chapter-10--storm-drains/section-7--conduit-systems.html' },
    'hdm-13-4': { label: 'HDM Ch. 13, Sec. 4: Storm water quantity management', url: HDM + 'chapter-13--storm-water-management/section-4--quantity-management.html' },
    'hdm-15': { label: 'HDM Ch. 15: Coastal hydraulic design (freeboard)', url: HDM + 'chapter-15--coastal-hydraulic-design/section-5--design-elevation-and-freeboard/freeboard-considerations.html' },
    'pdp-4-4-3': { label: 'PDP Manual 4.4.3: Drainage design at schematic', url: PDP + 'chapter-4--preliminary-engineering/4-4-geometric-schematic-design/4-4-3-drainage-design.html' },
    'pdp-7-7': { label: 'PDP Manual 7.7: Drainage design (final design)', url: PDP + 'chapter-7--final-design/7-7-drainage-design.html' },
    'pdp-7-7-9': { label: 'PDP Manual 7.7.9: Drainage plan sheets', url: PDP + 'chapter-7--final-design/7-7-drainage-design/7-7-9-drainage-plan-sheets.html' },
    'ord-du': { label: 'TxDOT ORD Drainage and Utilities workflows manual (Apr 2023)', url: 'https://www.txdot.gov/content/dam/docs/design/h-h/txdot-ord-du-workflows-manual-final-04-28-2023.pdf' },
    'ord-page': { label: 'TxDOT OpenRoads Designer page', url: 'https://www.txdot.gov/inside-txdot/division/design/3d-openroads.html' },
    'ord-training': { label: 'TxDOT course DES752: OpenRoads Designer for Drainage Utility', url: 'https://www.txdot.gov/business/resources/digital-delivery/digital-delivery-training/drainage/openroads-designer-for-drainage-utility.html' },
    'ebdlkup': { label: 'TxDOT EBDLKUP rainfall coefficient tool: user manual', url: 'https://www.txdot.gov/content/dam/docs/design/h-h/ebdlkup-user-manual.pdf' },
    'hh-update': { label: 'TxDOT H&H program update (Apr 2025): training, scour tools, ORD known issues', url: 'https://www.txdot.gov/content/dam/docs/division/brg/webinar/brg-des-conf-2025/h-h-program-update.pdf' },
    'hyd-report': { label: 'TxDOT Guidelines for Hydraulic Reports Format (Word file)', url: 'https://onlinemanuals.txdot.gov/TxDOTOnlineManuals/txdotmanuals/hyd/Hydraulic_Report_Guidelines.doc' },
    'bcc-hds': { label: 'TxDOT example hydraulic data sheet for a bridge-class culvert', url: 'https://www.txdot.gov/content/dam/docs/division/des/design-tools-and-training/pblr-resources/example-bcc-hds.pdf' },
    'connections': { label: 'TxDOT: Connections to TxDOT facilities (drainage from development)', url: 'https://www.txdot.gov/content/dam/docs/design/h-h/connections-to-txdot-facilities.pdf' },
    'hou-dev': { label: 'TxDOT Houston District drainage design guidelines for typical developments (Jul 2025)', url: 'https://www.txdot.gov/content/dam/docs/district/hou/permits-guidelines/drainage-design-guidelines-typical-projects-july2025.pdf' },
    'atlas14': { label: 'NOAA Atlas 14 Precipitation Frequency Data Server', url: 'https://hdsc.nws.noaa.gov/pfds/' },
    'atlas15': { label: 'NOAA Atlas 15: status page', url: 'https://water.noaa.gov/about/atlas15' },
    'streamstats': { label: 'USGS StreamStats', url: 'https://streamstats.usgs.gov/ss/' },
    'fhwa-sw': { label: 'FHWA hydraulics software (HY-8, Hydraulic Toolbox)', url: 'https://www.fhwa.dot.gov/engineering/hydraulics/software.cfm' },
    'hec-ras': { label: 'USACE HEC-RAS: downloads and manuals', url: 'https://www.hec.usace.army.mil/software/hec-ras/' },
    'ras-trouble': { label: "HEC-RAS User's Manual: Troubleshooting with HEC-RAS", url: 'https://www.hec.usace.army.mil/confluence/rasdocs/rasum/latest/troubleshooting-with-hec-ras' },
    'ras-stability': { label: "HEC-RAS User's Manual (6.1): Model stability for 1D unsteady flow", url: 'https://www.hec.usace.army.mil/confluence/rasdocs/rasum/6.1/performing-a-1d-unsteady-flow-analysis/model-accuracy-stability-and-sensitivity/model-stability' },
    'ras-2d-step': { label: "HEC-RAS 2D User's Manual: Selecting an appropriate grid size and time step", url: 'https://www.hec.usace.army.mil/confluence/rasdocs/r2dum/latest/running-a-model-with-2d-flow-areas/selecting-an-appropriate-grid-size-and-time-step' },
    'ras-2d-options': { label: "HEC-RAS 2D User's Manual: 2D computation options and tolerances", url: 'https://www.hec.usace.army.mil/confluence/rasdocs/r2dum/latest/running-a-model-with-2d-flow-areas/2d-computation-options-and-tolerances' },
    'fhwa-hy8': { label: 'FHWA HY-8 culvert hydraulic analysis program: download and notes', url: 'https://www.fhwa.dot.gov/engineering/hydraulics/software/hy8' },
    'swmm-manual': { label: "EPA SWMM User's Manual, version 5.2 (2022)", url: 'https://www.epa.gov/system/files/documents/2022-04/swmm-users-manual-version-5.2.pdf' },
    'hec-hms': { label: 'USACE HEC-HMS: downloads and manuals', url: 'https://www.hec.usace.army.mil/software/hec-hms/' },
    'hms-clark': { label: 'HEC-HMS Technical Reference Manual: Clark unit hydrograph model', url: 'https://www.hec.usace.army.mil/confluence/hmsdocs/hmstrm/transform/clark-unit-hydrograph-model' },
    'hms-clark-tcr': { label: 'HEC-HMS guide: how Tc and R change the Clark hydrograph', url: 'https://www.hec.usace.army.mil/confluence/hmsdocs/hmsguides/applying-transform-methods-in-hec-hms/estimating-clark-unit-hydrograph-parameters/time-of-concentration-and-storage-coefficient-impacts-to-the-hydrograph' },
    'swmm': { label: 'EPA Storm Water Management Model (SWMM)', url: 'https://www.epa.gov/water-research/storm-water-management-model-swmm' },
    'hec-22': { label: 'FHWA HEC-22: Urban Drainage Design Manual, 4th edition (2024)', url: 'https://www.fhwa.dot.gov/engineering/hydraulics/pubs/hif24006.pdf' },
    'hec-14': { label: 'FHWA HEC-14: Hydraulic Design of Energy Dissipators for Culverts and Channels', url: 'https://www.fhwa.dot.gov/engineering/hydraulics/pubs/06086/hec14.pdf' },
    'fema-msc': { label: 'FEMA Flood Map Service Center', url: 'https://msc.fema.gov/portal/home' },
    'nwp-2026': { label: 'USACE 2026 Nationwide Permits (Federal Register, Jan 8 2026)', url: 'https://www.govinfo.gov/content/pkg/FR-2026-01-08/html/2026-00121.htm' },
    'tceq-cgp': { label: 'TCEQ Construction General Permit TXR150000', url: 'https://www.tceq.texas.gov/permitting/stormwater/construction' }
  };

  /* The suite's own tools, linked from the topics they help with. */
  var TOOLS = {
    tc: { href: '../rational/index.html', name: 'Tc Studio', does: 'Time of concentration and Rational peak flow' },
    inlet: { href: '../drainage/index.html', name: 'Drainage Studio', does: 'Gutter spread, inlet capacity and spacing' },
    ditch: { href: '../ditch-table/index.html', name: 'Ditch', does: 'Station-by-station ditch depth and lining' },
    xs: { href: '../xs-ditch/index.html', name: 'XS Ditch', does: 'ORD cross sections to a ditch spreadsheet' },
    culvert: { href: '../culvert/index.html', name: 'Culvert Studio', does: 'Barrel sizing and headwater (HDS-5)' },
    culvert2: { href: '../culvert-claude/index.html', name: 'Culvert Claude', does: 'HY-8-style crossing analysis, explained' },
    swp3: { href: '../swp3-builder/index.html', name: 'SWP3 Builder', does: 'SWP3 summary sheet and erosion control' },
    est: { href: '../bid-estimator/index.html', name: 'Bid Estimator', does: 'Unit prices for the drainage estimate' },
    cost: { href: '../bid-cost/index.html', name: 'Bid Cost', does: 'Look up recent bid prices by item' },
    pm: { href: '../pm/index.html', name: 'Project Tracker', does: 'Track sheets and milestones' }
  };

  var PHASES = [
    { id: 'start', name: 'Scope', note: 'What is the job and what governs it' },
    { id: 'hydro', name: 'Hydrology', note: 'How much water' },
    { id: 'road', name: 'Roadway drainage', note: 'Get water off the pavement and out' },
    { id: 'cross', name: 'Cross drainage', note: 'Culverts, bridges and models' },
    { id: 'flood', name: 'Floodplain and permits', note: 'FEMA, USACE, TCEQ' },
    { id: 'deliver', name: 'Deliverables', note: 'ORD, sheets, report, QC' }
  ];

  var TOPICS = [
    /* ------------------------------------------------------------------ SCOPE */
    {
      id: 'overview', phase: 'start', title: 'How a TxDOT drainage job runs',
      blurb: 'The order of work, who approves what, and which manual wins.',
      plain: 'A TxDOT drainage design follows the same road every time: find out what water reaches the project, decide how big each structure must be for the design storm, check what happens in the 100-year storm, prove you did not make flooding worse for anyone, then document it in a report and on the plan sheets. This guide walks that road in order.',
      steps: [
        ['Read the scope and find the drainage tasks', 'Work authorization, schematic, and the district\'s expectations for the drainage report and milestones (30/60/90%).'],
        ['Learn who reviews your work', 'The District Hydraulics Engineer (DHE) is your first call. The Design Division Hydraulics Branch (DES-HYD) reviews bridge-class structures, exceptions and anything unusual.'],
        ['Set the criteria before sizing anything', 'Functional class of each road decides the design storm. Write the criteria down and get the district to agree (see Design criteria).'],
        ['Do hydrology, then hydraulics, then impacts', 'Existing condition first, then proposed, both for the design storm and the 1% (100-year) check flood.'],
        ['Coordinate early with the floodplain administrator', 'If any work touches a FEMA flood zone, contact the local Floodplain Administrator (FPA) at the start, not at the end.'],
        ['Document as you go', 'Keep assumptions, sources and model files in order. The report is much easier when notes exist.'],
        ['Submit for review before the final milestone', 'Final drainage report and calculations go to the district, then DES-HYD, before the final (90%) milestone.']
      ],
      criteria: [
        ['Design standards are minimums', 'The standards in the hydrology chapter are minimums. Going higher needs DHE approval.', 'HDM', 'hdm-4-3'],
        ['Design for existing land use', 'All drainage facilities are designed for existing land use. Future land use is at the district\'s discretion with DHE approval.', 'HDM', 'hdm-4-3'],
        ['No harm to others', 'The project must not negatively affect existing facilities upstream, next to, or downstream. Carry the water surface comparison far enough that proposed matches existing.', 'HDM', 'hdm-4-3'],
        ['Variances are written down', 'A variance from a standard must always be justified in writing. Call DES-HYD early; ignoring criteria can delay letting.', 'HDM', 'hdm-2-4'],
        ['Final report review', 'Final drainage report: district review, then DES H&H review and approval before the final (90%) milestone, signed and sealed by the drainage engineer of record.', 'PDP', 'pdp-7-7']
      ],
      watch: [
        'Sizing pipes before the criteria are agreed. A changed design storm at 60% means redoing everything.',
        'Treating a city or county drainage manual as if it governs a TxDOT road. TxDOT criteria govern on TxDOT right-of-way; local criteria matter where you connect to their system or work in their floodplain.',
        'Leaving FEMA coordination and permits to the end. A CLOMR alone can take six to twelve months.'
      ],
      refs: ['hdm-org', 'hdm-2-4', 'hdm-2-5', 'hdm-3-4', 'pdp-7-7'],
      see: ['scoping', 'criteria', 'report']
    },
    {
      id: 'scoping', phase: 'start', title: 'Scoping, data collection and the field visit',
      blurb: 'What to gather before you open any software.',
      plain: 'Most drainage mistakes are data mistakes. Before any calculation, collect the mapping, the old plans, the flood history and the survey, and walk the site. You are looking for where water comes from, where it goes today, and what could get hurt if it rises.',
      steps: [
        ['Get the survey and confirm the vertical datum', 'NAVD 88 or NGVD 29? Old plans and FEMA models are often on a different datum than new survey. Record the datum; it goes on the plans, in the file and in the report.'],
        ['Pull the old plans and studies', 'As-builts, previous hydraulic reports, bridge inspection and scour records, earlier TxDOT or other-agency studies.'],
        ['Download terrain and mapping', 'LiDAR, aerials, USGS topo, soils (NRCS Web Soil Survey), land use, and the FEMA flood map and Flood Insurance Study.'],
        ['Find the gages and flood history', 'USGS stream gages on or near the stream, high water marks, maintenance office memory of flooding, road closures, debris problems.'],
        ['Ask for the FEMA effective model', 'If the crossing is in a mapped flood zone, request the effective model from the FPA or FEMA now. It can take weeks.'],
        ['Walk the site', 'Photograph each crossing upstream and downstream, channel condition and roughness, erosion, drift, utilities, nearby buildings and their floor levels, outfall condition.'],
        ['Survey what the models need', 'Channel cross sections, structure openings and inverts, roadway low points, finished floors near the floodplain, downstream controls.'],
        ['List the agreements and neighbors', 'Existing drainage agreements with cities, counties or drainage districts, and whether new ones are needed.'],
        ['Mark every outfall', 'Where does each system leave the right-of-way, and is that outfall adequate and legally available?']
      ],
      criteria: [
        ['What preliminary design must cover', 'Field reconnaissance, stream and watershed data, earlier studies, survey of existing structures and streams, floodplain topography, flood discharge versus probability, existing and proposed flood profiles.', 'HDM', 'hdm-3-4'],
        ['Cross-drainage is set early', 'Locations and sizes of cross-drainage structures are set early because they control the roadway profile.', 'HDM', 'hdm-3-4'],
        ['Data that must be documented', 'Field survey data, vertical datum, historical data, FEMA FIS data and maps, soil maps, land use maps, stream gage data.', 'HDM', 'hdm-3-5-tables'],
        ['Third-party studies', 'TxDOT may use earlier studies by others, cleared with the DHE. For NFIP compliance their use may be required.', 'HDM', 'hdm-4-3']
      ],
      watch: [
        'Mixing datums between survey, LiDAR and the FEMA model. A one-foot shift hides inside a lot of projects.',
        'Trusting a drainage area drawn only from LiDAR in flat terrain. Storm drains, road crowns and berms move water where contours do not show.',
        'Skipping the downstream look. The outfall and the tailwater decide half the design.'
      ],
      refs: ['hdm-3-4', 'pdp-4-4-3', 'hdm-3-5-tables', 'hdm-4-3', 'fema-msc', 'streamstats'],
      see: ['criteria', 'hydro-method', 'fema']
    },
    {
      id: 'criteria', phase: 'start', title: 'Design criteria and design storms',
      blurb: 'Which storm each structure is sized for, and the 100-year check.',
      plain: 'TxDOT sizes each drainage structure for a design storm that depends on how important the road is, then checks what happens in the 1% (100-year) storm. The design storm is where the structure must work. The check flood is where you look for danger: where does the extra water go, and who does it reach?',
      steps: [
        ['Find the functional class of every roadway', 'Freeway main lanes, principal arterial, minor arterial or collector (frontage roads count here), local road, off-system.'],
        ['Pick the design AEP from Table 4-2', 'Use the recommended value unless the district directs otherwise. Write down why if you depart from it.'],
        ['Write a one-page criteria memo', 'Design storm per structure type, check flood, allowable ponding, allowable headwater, velocity limits, rainfall source, software. Get district agreement.'],
        ['Run the check flood on everything', 'Every facility, storm drains included, is evaluated for the 1% AEP event.'],
        ['Ask about scour frequencies for bridges', 'Scour design and check floods come from the TxDOT Geotechnical Manual, not from Table 4-2.']
      ],
      criteria: [
        ['Freeway main lanes: culverts and bridges', '2% AEP (50-year). Federal directives require interstate highways, bridges and culverts to be designed for the 2% event.', 'HDM', 'hdm-4-6'],
        ['Principal arterials: culverts and small bridges', 'Recommended 4% AEP (25-year). Options: 10% or 2%. Major river crossings: 2% (50-year).', 'HDM', 'hdm-4-6'],
        ['Minor arterials and collectors, including frontage roads', 'Culverts: recommended 10% (10-year), options 20% or 4%. Small bridges: recommended 4% (25-year), options 10% or 2%. Major river crossings: recommended 2%, option 4%.', 'HDM', 'hdm-4-6'],
        ['Local roads and streets', 'Culverts and small bridges: 50%, 20% or 10% AEP (2-, 5- or 10-year); no single recommended value.', 'HDM', 'hdm-4-6'],
        ['Off-system projects', 'FHWA policy is "same or slightly better" than existing.', 'HDM', 'hdm-4-6'],
        ['Storm drains on interstates and controlled-access main lanes', 'Inlets, pipe and roadside ditches: 10% AEP (10-year). Inlets for depressed roadways: 2% AEP (50-year).', 'HDM', 'hdm-4-6'],
        ['Storm drains on other highways and frontage roads', 'Inlets, pipe and roadside ditches: recommended 20% AEP (5-year), options 50% or 10%. Inlets for depressed roadways: recommended 4% (25-year), option 2%.', 'HDM', 'hdm-4-6'],
        ['Places with no overflow relief', 'Storm drains at underpasses, depressed roadways and similar spots with no overflow relief should be designed for the 2% AEP event.', 'HDM', 'hdm-4-6'],
        ['Sag points', 'Storm drains that drain sag points: minimum 50-year storm. This is stricter than the 25-year that Table 4-2 recommends for depressed-roadway inlets on other highways, so settle which one applies with the district before sizing.', 'PDP', 'pdp-7-7'],
        ['Check flood', '1% AEP (100-year) for all facilities. It is not a capacity target: the 100-year flow does not have to fit in the pipe. You show where the overflow goes and that it does not create significant risk.', 'HDM', 'hdm-4-6'],
        ['Check flood tailwater', 'Consider the receiving stream\'s 100-year level: it can raise the hydraulic grade line or reverse flow.', 'HDM', 'hdm-4-6']
      ],
      watch: [
        'Calling a frontage road a "freeway". Frontage roads are in the minor arterial and collector row.',
        'Forgetting the check flood on a storm drain. It applies to storm drains too.',
        'Using a city\'s 100-year design requirement as the TxDOT design storm without district direction. Confirm which one the district wants and document it.'
      ],
      refs: ['hdm-4-6', 'hdm-2-4', 'pdp-7-7'],
      see: ['hydro-method', 'inlets', 'culverts', 'bridges']
    },
    {
      id: 'basics', phase: 'start', title: 'Hydraulics in ten minutes',
      blurb: 'The five ideas every calculation in this guide is built on.',
      plain: 'Almost everything in drainage design comes from five ideas. Flow is velocity times area. Rougher, flatter channels carry less. Water has energy as depth and as speed, and it loses energy to friction and at every structure. Calm (subcritical) flow is controlled from downstream, so you compute from the outfall upward. And the water level in a full pipe is the hydraulic grade line, not the pipe.',
      steps: [
        ['Continuity: Q = V × A', 'Flow rate equals average velocity times flow area. Squeeze the area and the velocity goes up.'],
        ['Manning: how much a channel or pipe carries', 'V = (1.486 / n) × R^(2/3) × S^(1/2). Rougher (bigger n) or flatter (smaller S) means slower.'],
        ['Hydraulic radius R = area ÷ wetted perimeter', 'A measure of how efficiently the shape carries water.'],
        ['Energy: elevation plus depth plus velocity head', 'Total energy at a point is the flow line elevation, plus the depth, plus the velocity head V² / 2g. It drops in the direction of flow by the friction and structure losses.'],
        ['Friction loss = friction slope × length', 'The friction slope comes from Manning\'s equation rearranged for the flow you have.'],
        ['Froude number tells you which way control works', 'Below 1.0 is subcritical (calm, deep): controlled from downstream. Above 1.0 is supercritical (fast, shallow).'],
        ['Compute subcritical profiles from downstream to upstream', 'That is why a storm drain HGL starts at the outfall and a HEC-RAS model needs a downstream boundary.'],
        ['Open channel or pressure flow', 'A pipe that is not submerged behaves as an open channel. Once submerged, the water level is the hydraulic grade line above the pipe.']
      ],
      criteria: [
        ['Manning constant', '1.486 for English units, 1.0 for metric.', 'HDM', 'hdm-6-1'],
        ['Subcritical flow', 'A Froude number less than 1.0 indicates subcritical flow, controlled from downstream; calculations proceed from downstream to upstream. Most Texas streams are subcritical.', 'HDM', 'hdm-6-1'],
        ['Avoid critical flow', 'A Froude number of 1.0 should be avoided if at all possible.', 'HDM', 'hdm-6-1'],
        ['Roughness range', 'n-values for Texas streams and channels range from 0.200 to 0.012; values outside this range are probably unrealistic.', 'HDM', 'hdm-6-1'],
        ['Subdividing cross sections', 'Subdivide overbank areas if the main channel depth is more than twice the depth at the overbank edge.', 'HDM', 'hdm-6-1'],
        ['Conduit roughness', 'Concrete box or pipe 0.012; corrugated metal pipe 0.015 to 0.027; plastic 0.012 to 0.024.', 'HDM', 'hdm-6-2'],
        ['Pressure flow', 'When the conduit is submerged, pressure flow exists; depth then means the distance from the flow line to the hydraulic grade line.', 'HDM', 'hdm-6-2'],
        ['Friction loss', 'Compute friction loss as the product of friction slope and length of conduit; other losses include entrance, exit and junction losses.', 'HDM', 'hdm-6-2'],
        ['Steep or mild', 'When critical depth is higher than uniform depth the slope is steep; when lower, mild.', 'HDM', 'hdm-6-2']
      ],
      watch: [
        'Slope entered as percent where the equation wants ft/ft.',
        'Using the pipe slope as the friction slope when the pipe is surcharged.',
        'An n-value copied from another project without looking at the channel.'
      ],
      tools: ['ditch', 'culvert', 'inlet'],
      refs: ['hdm-6-1', 'hdm-6-2', 'hdm-7-6'],
      see: ['storm-drain', 'ditches', 'culverts', 'hecras-1d']
    },
    {
      id: 'milestones', phase: 'start', title: 'What is due at each stage',
      blurb: 'Drainage work by project phase, from planning to letting.',
      plain: 'Drainage is not one task at the end. Cross-drainage sizes and bridge limits are needed early because they set the road profile and the right-of-way. Storm drain details come later. Knowing what each stage expects keeps the drainage design from holding up the project.',
      steps: [
        ['Planning and programming', 'Planning-level cost, and a first look at whether drainage will be a major challenge. Talk to the DHE.'],
        ['Design concept conference', 'Bring the H&H background, the major drainage features and the regulatory constraints.'],
        ['Schematic and preliminary design', 'Field work, data, existing-condition models, locations and sizes of cross-drainage structures, bridge limits and spans, storm drain trunk alignment and outfalls.'],
        ['Environmental', 'Preliminary studies of impacts on waterways and floodplains; temporary and permanent storm water measures.'],
        ['Right-of-way', 'Drainage easements, outfall channels, detention sites and pump station sites identified in time to be acquired.'],
        ['Preliminary bridge layout review', 'Hydraulic data for each bridge and bridge-class culvert reviewed with the layout.'],
        ['Detailed design', 'Refine H&H with final survey and geometry; inlets, laterals, culvert end treatments, outlet protection, scour.'],
        ['Final drainage report', 'District review, then DES H&H, before the final (90%) milestone.'],
        ['FPA notification', 'As soon as hydraulic design is complete and no later than submission for letting.'],
        ['PS&E', 'Drainage sheets, hydraulic data sheets, SWP3, quantities, general notes and special provisions.']
      ],
      criteria: [
        ['Planning', 'Develop a planning-level cost estimate; run initial H&H where drainage is a significant challenge; consult the DHE.', 'HDM', 'hdm-3-4'],
        ['Preliminary design', 'Set cross-drainage locations and sizes early; determine bridge limits, span type and lengths, bent locations and orientation; size storm drain trunk alignment, size and profile.', 'HDM', 'hdm-3-4'],
        ['Agreements', 'Identify existing drainage agreements with other agencies and whether new ones are needed.', 'HDM', 'hdm-3-4'],
        ['Environmental', 'Perform preliminary hydraulic studies of impacts on waterways and floodplains.', 'HDM', 'hdm-3-4'],
        ['PS&E development', 'Refine H&H; complete scour evaluation; finalize culvert sizes, inverts, end treatments and outlet protection; inlet sizing, spacing and laterals; contribute to the SW3P.', 'HDM', 'hdm-3-4'],
        ['Approval', 'The district reviews final calculations and reports, then submits to DES-HYD for approval before PS&E submittal.', 'HDM', 'hdm-3-4'],
        ['Report timing', 'Final drainage report reviewed and approved before the final (90%) milestone.', 'PDP', 'pdp-7-7'],
        ['FPA timing', 'FPA Notification no later than when the project is submitted for letting.', 'HDM', 'hdm-5-6-fpa'],
        ['30 / 60 / 90%', 'What exactly is due at each percent milestone varies by district and contract. Use the district\'s PS&E checklist and the work authorization.', 'Practice', null]
      ],
      watch: [
        'Waiting for final geometry to start the bridge and culvert hydraulics.',
        'Finding at 60% that the outfall needs an easement nobody requested.',
        'A drainage report first seen by the district at 95%.'
      ],
      tools: ['pm'],
      refs: ['hdm-3-4', 'pdp-4-4-3', 'pdp-7-7', 'hdm-5-6-fpa'],
      see: ['overview', 'report', 'qaqc', 'fema']
    },

    /* -------------------------------------------------------------- HYDROLOGY */
    {
      id: 'hydro-method', phase: 'hydro', title: 'Choosing a hydrology method',
      blurb: 'Rational, hydrograph, regression or gage: which one fits.',
      plain: 'There is no single required method. You choose by drainage area, by what data exists, and by whether storage (ponds, wide floodplains) matters. Then you compare against a second method or against what the site has actually done in past floods, and you write down why you chose it.',
      steps: [
        ['Delineate every drainage area', 'To each inlet, ditch, culvert and bridge. Field-check divides in flat or urban areas.'],
        ['Sort the areas by size and type', 'Small roadway areas, off-site areas to culverts, and stream watersheds to bridges usually need different methods.'],
        ['Check for storage', 'Ponds, lakes, detention, or a floodplain that stores water rule out the Rational method.'],
        ['Look for a stream gage and for an existing FEMA study', 'A long gage record or effective FEMA flows change the answer to "what flow do I use".'],
        ['Pick the method and a comparison method', 'Compare results and the site\'s history; use the flow that best reflects local conditions. Do not average methods.'],
        ['Write the reason down', 'The reason for the method is a required part of the documentation.']
      ],
      criteria: [
        ['Rational method', 'Urban or rural watersheds up to about 200 acres with no significant flood storage. Gives a peak flow only. Best for storm drains, small side and median ditches, driveway pipes.', 'HDM', 'hdm-4-7'],
        ['Hydrograph method', 'Use when the project is affected by, or affects, a detention or retention pond, or whenever you need the full hydrograph (peak, timing, volume).', 'HDM', 'hdm-4-7'],
        ['Omega EM regression equations', 'For natural basins without gage data. Reliable above about 10 sq mi. Below 10 sq mi a comparison method should be used; below about 5 sq mi one must be used; below 1 sq mi do not use.', 'HDM', 'hdm-4-7'],
        ['Regression limits', 'Texas regression equations were developed for watersheds with less than 10% impervious cover. Do not use them for more developed watersheds.', 'HDM', 'hdm-4-7'],
        ['Stream gage statistics', 'Particularly useful where there are more than 20 years of gage record at or near the site on the same stream.', 'HDM', 'hdm-4-7'],
        ['Other methods', 'Alternative methods may be used with approval from the DHE or DES-HYD.', 'HDM', 'hdm-4-7'],
        ['Inside a FEMA flood zone', 'Start from the effective flows. If you do not use them, justify it in the report and on the plan sheet.', 'HDM', 'hdm-5-5']
      ],
      watch: [
        'Stretching the Rational method past about 200 acres because it is quick.',
        'Using a regression equation on an urbanized watershed.',
        'Averaging two methods to split the difference. The manual does not recommend it.'
      ],
      tools: ['tc'],
      refs: ['hdm-4-7', 'hdm-4-3', 'hdm-4-10', 'hdm-5-5'],
      see: ['rainfall', 'rational', 'hydrograph', 'regression']
    },
    {
      id: 'rainfall', phase: 'hydro', title: 'Rainfall: NOAA Atlas 14',
      blurb: 'Where the rain numbers come from, and the status of Atlas 15.',
      plain: 'Rainfall depth and intensity for Texas come from NOAA Atlas 14, Volume 11 (2018). TxDOT adopted it in the 2019 manual update. For the Rational method TxDOT turns Atlas 14 into three coefficients per county (e, b, d) so intensity can be computed for any duration.',
      steps: [
        ['Confirm the rainfall source with the district', 'Atlas 14 is the manual\'s source. A legacy source needs DHE or DES-HYD approval and a note on the plans or in the report.'],
        ['For Rational: get the county e, b, d coefficients', 'Use TxDOT\'s Atlas 14 coefficient spreadsheet (EBDLKUP) for the county and the design AEP.'],
        ['For hydrograph work: get depths from the NOAA server', 'Pull depth-duration-frequency values at the watershed centroid from the Precipitation Frequency Data Server.'],
        ['Note which series you used', 'Partial duration or annual maximum. Some districts specify one; record it.'],
        ['Apply areal reduction only for large watersheds', 'Negligible under 10 square miles.'],
        ['Record everything', 'Location, date pulled, AEPs, durations, and series go in the report.']
      ],
      criteria: [
        ['Source', 'NOAA Atlas 14, Volume 11 should be used for all projects. Exceptions need DHE or DES-HYD approval and must be noted on the plans or drainage report.', 'HDM', 'hdm-4-12'],
        ['Intensity equation', 'I = b / (tc + d)^e, with I in inches per hour and tc in minutes; e, b and d by county and AEP.', 'HDM', 'hdm-4-12'],
        ['Shortest duration', 'The minimum duration for computing rainfall intensity is 10 minutes.', 'HDM', 'hdm-4-12'],
        ['Design storm for hydrographs', 'A 24-hour storm is the TxDOT starting point; check sensitivity to other durations.', 'HDM', 'hdm-4-13'],
        ['Time pattern of the storm', 'Acceptable: NRCS, balanced storm, Texas storm. Continued use of NRCS Type II and III is no longer recommended; the balanced storm is preferred.', 'HDM', 'hdm-4-13'],
        ['Areal reduction', 'Negligible for drainage areas under 10 square miles; larger areas need adjustment.', 'HDM', 'hdm-4-13'],
        ['Houston District development reviews', 'Partial duration series values are required for developments discharging to TxDOT right-of-way in the Houston District.', 'TxDOT', 'hou-dev'],
        ['NOAA Atlas 15', 'The national replacement for Atlas 14 was not final in late 2026. NOAA\'s page gives publication for the lower 48 states as no earlier than September 2027. Until TxDOT directs otherwise, the manual\'s source remains Atlas 14. Check status before starting a new job.', 'Federal', 'atlas15']
      ],
      watch: [
        'Using pre-2018 rainfall (TP-40, Hydro-35, or old EBDLKUP coefficients) out of an old spreadsheet.',
        'Pulling rainfall at the project site when the watershed centroid is miles away and wetter.',
        'Entering tc in hours into an equation that expects minutes.'
      ],
      tools: ['tc'],
      refs: ['hdm-4-12', 'hdm-4-13', 'hdm-notice', 'ebdlkup', 'atlas14', 'atlas15'],
      see: ['rational', 'hydrograph']
    },
    {
      id: 'rational', phase: 'hydro', title: 'Time of concentration and the Rational method',
      blurb: 'Q = CiA for small areas: inlets, ditches, small culverts.',
      plain: 'For small areas the peak flow is Q = C × i × A: a runoff coefficient, times rainfall intensity, times area. Intensity depends on the time of concentration (tc), the time for water from the farthest point to arrive. Shorter tc means harder rain and more flow.',
      steps: [
        ['Draw the longest flow path', 'From the most hydraulically remote point to the design point. Split it into sheet flow, shallow concentrated flow and channel or pipe flow.'],
        ['Compute tc', 'NRCS method (sum of the three travel times) or Kerby-Kirpich, whichever fits the watershed.'],
        ['Apply the 10-minute floor', 'If tc comes out under 10 minutes, use 10.'],
        ['Compute intensity', 'From the county e, b, d coefficients at the design AEP.'],
        ['Choose C', 'From the urban table by land use, the rural equation (relief + soil + cover + surface), or an area-weighted composite for mixed land use.'],
        ['Compute Q = CiA for the design storm and the 100-year', 'Area in acres, i in inches per hour, Q in cfs.'],
        ['For a storm drain, carry tc down the system', 'At each junction the governing tc is the longest of the inlet times plus pipe travel time. Flows are not simply added.'],
        ['Check the assumptions', 'If storage shows up (detention, big ponding), switch to a hydrograph method.']
      ],
      criteria: [
        ['Area limit', 'Up to about 200 acres with no significant flood storage.', 'HDM', 'hdm-4-12'],
        ['Minimum duration', '10 minutes.', 'HDM', 'hdm-4-12'],
        ['Sheet flow length', 'Sheet flow usually becomes shallow concentrated flow after about 100 feet.', 'HDM', 'hdm-4-11'],
        ['Kerby-Kirpich range', 'Watersheds of 0.25 to 150 sq mi, main channel 1 to 50 miles long, slopes 0.002 to 0.02 ft/ft.', 'HDM', 'hdm-4-11'],
        ['NRCS method', 'For small watersheds where most flow is overland, so storm drains do not dominate the timing.', 'HDM', 'hdm-4-11'],
        ['Rural C', 'C = Cr + Ci + Cv + Cs (relief, soil infiltration, vegetal cover, surface), Table 4-11.', 'HDM', 'hdm-4-12'],
        ['Frequency factor', 'In ORD, keep "Use Rational Method Frequency Factors" set to False and do not allow C above 1.0.', 'TxDOT', 'ord-du'],
        ['Runoff for storm drains', 'Storm drain runoff is covered in Ch. 10, Sec. 3.', 'HDM', 'hdm-10-3']
      ],
      watch: [
        'A sheet flow length of 300 feet. Keep it to about 100.',
        'Adding peak flows from two areas with different tc. Recompute with the combined area and the longer tc.',
        'A tc so long the answer looks wrong. If a small paved area has tc of 40 minutes, the path is wrong.'
      ],
      tools: ['tc'],
      refs: ['hdm-4-11', 'hdm-4-12', 'hdm-10-3', 'ebdlkup'],
      see: ['rainfall', 'inlets', 'storm-drain', 'ditches']
    },
    {
      id: 'hydrograph', phase: 'hydro', title: 'Hydrograph method (NRCS, Clark) and HEC-HMS',
      blurb: 'When you need volume and timing, not just a peak.',
      plain: 'A hydrograph shows flow over time. You need one whenever storage matters: detention ponds, routing through a lake or wide floodplain, combining streams that peak at different times, or feeding an unsteady HEC-RAS or SWMM model. The usual tool is HEC-HMS with NRCS curve number losses and a unit hydrograph. The unit hydrograph is the shape one inch of runoff takes at the outlet. The two you will meet most are the NRCS dimensionless shape, set by a lag time, and the Clark unit hydrograph, set by a time of concentration and a storage coefficient.',
      steps: [
        ['Subdivide the watershed only where it matters', 'Break at ponds, confluences, land use changes and points of interest. More subbasins is not more accurate.'],
        ['Build the design storm', 'Atlas 14 depths, 24-hour duration to start, balanced or Texas storm pattern. Reduce for area only above 10 square miles.'],
        ['Set losses', 'NRCS curve number from soil group (A to D) and land cover, or initial and constant rate, or Green and Ampt.'],
        ['Set the transform', 'NRCS dimensionless unit hydrograph with lag time from tc, or the Clark unit hydrograph with a time of concentration and a storage coefficient R. Record the peak rate factor (NRCS) or where Tc and R came from (Clark).'],
        ['Route between subbasins', 'Channel routing in reaches, reservoir routing through ponds and lakes.'],
        ['Run existing and proposed for each AEP', 'Same storm, same parameters, only the things the project changes are different.'],
        ['Sanity-check the peak', 'Against regression equations, a nearby gage, or FEMA flows. Explain big differences.'],
        ['Save the model for the submittal', 'Reviewers will ask for the HEC-HMS project files.']
      ],
      criteria: [
        ['Storm duration', 'Typically four or five times the time of concentration; 24 hours is the TxDOT starting point, with a sensitivity check.', 'HDM', 'hdm-4-13'],
        ['Rainfall pattern', 'NRCS, balanced or Texas storm are acceptable. Type II and III are no longer recommended; balanced storm preferred.', 'HDM', 'hdm-4-13'],
        ['Curve number range', 'Practical range 30 to 98, by hydrologic soil group and cover; initial abstraction generally 0.2S.', 'HDM', 'hdm-4-13'],
        ['Climatic adjustment of CN', 'The manual allows a regional adjustment; the adjusted CN should not fall below the dry-condition value or 60, whichever is greater.', 'HDM', 'hdm-4-13'],
        ['Peak rate factor', 'The 2019 manual update added guidance on the unit hydrograph peak rate factor. Read it before accepting the software default.', 'HDM', 'hdm-notice'],
        ['Clark unit hydrograph: what it models', 'Two things in turn: translation, the movement of runoff to the outlet with delay but no flattening, then attenuation, modeled as a linear reservoir at the outlet.', 'Federal', 'hms-clark'],
        ['Clark: the two inputs', 'Time of concentration Tc and storage coefficient R, both in hours in HEC-HMS. A time-area curve is optional because the program supplies a default.', 'Federal', 'hms-clark'],
        ['Clark: what Tc and R do', 'A larger Tc shifts the hydrograph later. A larger R flattens it, lowers the peak and stretches the falling limb. A smaller R narrows it and raises the peak.', 'Federal', 'hms-clark-tcr'],
        ['Clark: where R comes from', 'Usually from a regional regression on the ratio R / (Tc + R), which tends to stay fairly constant within a region. Small ratios give sharp hydrographs (urban), large ratios broad ones (flat, swampy).', 'Federal', 'hms-clark'],
        ['Clark on a TxDOT job', 'Clark is common in local flood studies and in FEMA models you may inherit. Before choosing it for a new design, confirm with the district that the method and your source for Tc and R are accepted.', 'Practice', null],
        ['Time step', 'Small enough to define the rising limb: a common rule is no more than about one-fifth of the lag time.', 'Practice', null]
      ],
      watch: [
        'Leaving the default Type II or Type III storm in an old template.',
        'A curve number picked to hit a target flow. Reviewers check it against the soils map.',
        'A Clark storage coefficient borrowed from another region, or tuned to hit a flow, with no source written down.',
        'Comparing existing and proposed runs that use different storms or time steps.'
      ],
      refs: ['hdm-4-13', 'hdm-notice', 'hec-hms', 'hms-clark', 'hms-clark-tcr', 'atlas14'],
      see: ['rainfall', 'detention', 'swmm', 'hecras-1d']
    },
    {
      id: 'regression', phase: 'hydro', title: 'Regression equations, gages and StreamStats',
      blurb: 'Flows for natural streams without building a rainfall model.',
      plain: 'For a natural stream, the flow for a given return period can be estimated from watershed size, mean annual rainfall and channel slope using the Texas (Omega EM) regression equations, or directly from a long stream gage record. These are also the standard cross-check on any model.',
      steps: [
        ['Measure the inputs', 'Drainage area, mean annual precipitation, main channel slope, and the Omega EM parameter from the manual\'s map.'],
        ['Confirm the watershed qualifies', 'Natural basin, less than 10% impervious cover, no major regulation by dams.'],
        ['Compute flows for each AEP', 'By hand from the manual, or with USGS StreamStats.'],
        ['If a gage exists, analyze it', 'Peak flow frequency by Bulletin 17C. A gage on the same stream with a long record beats any equation.'],
        ['Compare with other methods', 'Required by drainage area: see the limits below.'],
        ['Document the comparison', 'A short table of flows by method and the one you adopted, with the reason.']
      ],
      criteria: [
        ['Where regression is reliable', 'Above about 10 square miles.', 'HDM', 'hdm-4-7'],
        ['Small watersheds', 'Under 10 sq mi a comparison method should be used; under about 5 sq mi it must be; under 1 sq mi do not use regression.', 'HDM', 'hdm-4-7'],
        ['Impervious cover', 'Developed for watersheds with less than 10% impervious cover.', 'HDM', 'hdm-4-7'],
        ['Gage records', 'Statistical analysis is particularly useful with more than 20 years of record on the same stream at or near the site.', 'HDM', 'hdm-4-7'],
        ['Off-system crossings', 'The comparison requirement may be relaxed at the engineer\'s discretion because these are designed "same or slightly better".', 'HDM', 'hdm-4-7'],
        ['Texas StreamStats', 'USGS, with TxDOT, is rebuilding Texas StreamStats on statewide lidar with a denser stream network. Check what is live for your basin.', 'TxDOT', 'hh-update']
      ],
      watch: [
        'Using regression flows on a creek with a subdivision built across the headwaters.',
        'Ignoring a dam or large detention upstream of the gage or the site.',
        'Reporting more significant digits than the method deserves.'
      ],
      refs: ['hdm-4-10', 'hdm-4-7', 'streamstats', 'hh-update'],
      see: ['hydro-method', 'bridges', 'hecras-1d']
    },

    /* ------------------------------------------------------ ROADWAY DRAINAGE */
    {
      id: 'inlets', phase: 'road', title: 'Pavement drainage and inlets',
      blurb: 'Gutter spread, inlet type, spacing and sags.',
      plain: 'On a curbed road, rain runs to the gutter and spreads into the lane until an inlet takes it. Your job is to place inlets so the water never spreads farther than allowed, and to make sure low points (sags) cannot trap deep water.',
      steps: [
        ['Get the roadway geometry', 'Cross slope, longitudinal grade, gutter and lane widths, curb type, superelevation transitions, and every low point from the profile.'],
        ['Set the allowable ponded width', 'By roadway type (see criteria).'],
        ['Place the must-have inlets first', 'Upstream of sags, intersections, gore islands, superelevation transitions, driveways, crosswalks and curb ramps. At intersections, ramps, driveways, crosswalks and curb ramps they should catch all of the flow.'],
        ['Size sag inlets', 'Treat a sag as the end of the line. Apply a clogging allowance and add flanking inlets where ponding would be serious.'],
        ['Space the on-grade inlets', 'Start at the high point. Go downhill until spread reaches the limit, place an inlet, compute what it catches and what bypasses, repeat.'],
        ['Carry bypass flow downstream', 'Bypass from each inlet adds to the next one. Keep it to about 0.5 cfs or less, and to zero at the must-capture locations.'],
        ['Check the 100-year', 'Where does water go when the inlets are overwhelmed? It should follow the street or ditch, not enter buildings or cross main lanes.'],
        ['Number every inlet and tabulate', 'Station, offset, type, length, drainage area, C, tc, Q, spread, capture, bypass.']
      ],
      criteria: [
        ['Ponding: interstate and controlled-access main lanes', 'Up to one-half the width of the outer lane.', 'HDM', 'hdm-10-4-pond'],
        ['Ponding: major highways (two or more lanes each way)', 'Up to the full width of the outer lane.', 'HDM', 'hdm-10-4-pond'],
        ['Ponding: minor highways', 'Width and depth must let one lane of traffic in each direction pass safely.', 'HDM', 'hdm-10-4-pond'],
        ['Depth at the curb', 'Flow depth should not exceed the curb height.', 'HDM', 'hdm-10-4-pond'],
        ['Where inlets go first', 'Place inlets upstream of sags, street intersections, gore islands, superelevation transitions, driveways, crosswalks and curb ramps.', 'HDM', 'hdm-10-5'],
        ['Must-capture locations', 'Inlets at intersections, ramps, driveways, crosswalks and curb ramps should be designed to capture 100% of the flow.', 'HDM', 'hdm-10-5'],
        ['Bypass on grade', 'Bypass (carryover) from an inlet on grade usually should not exceed about 0.5 cfs, and it must be picked up at another named point in the system.', 'HDM', 'hdm-10-6'],
        ['Where the ponded width is measured', 'The limits are written in terms of the outer traffic lane. Where there is a shoulder or a gutter, water covers that first, so the spread you compute from the curb may be the shoulder width plus the allowed part of the lane. Confirm how the district measures it.', 'Practice', null],
        ['Sag slope', 'At a sag vertical curve, approximate the longitudinal slope as one-half of the tangent grade.', 'HDM', 'hdm-10-5'],
        ['Sag clogging', 'Grate inlets in sags: safety factor of about 2 (half the grate assumed clogged). Curb inlets: somewhat lower.', 'HDM', 'hdm-10-5'],
        ['Flanking inlets', 'On each side of a sag inlet where significant ponding can occur (underpasses, sag curves). Analyze as on-grade inlets 50 or 100 ft from the low point.', 'HDM', 'hdm-10-5'],
        ['Gutter depression at curb inlets', '0 to 1 in. where the gutter is in the traffic lane; 1 to 3 in. outside the traffic lane or in a parking lane.', 'HDM', 'hdm-10-5'],
        ['Combination inlets', 'Useful in sags because the curb opening still works if the grate clogs. Capacity is the grate plus only the curb opening upstream of it.', 'HDM', 'hdm-10-5'],
        ['Trench drains', 'On TxDOT roadways grates must be non-removable with at least 60% open area.', 'HDM', 'hdm-10-5'],
        ['Design storm', 'From Table 4-2: see Design criteria.', 'HDM', 'hdm-4-6'],
        ['Method', 'Gutter and inlet equations follow FHWA HEC-22 (4th edition, 2024, is the edition TxDOT training now uses).', 'TxDOT', 'hh-update']
      ],
      watch: [
        'A flat spot in a superelevation transition with no inlet. Water crosses the lanes there.',
        'Checking spread only at the inlet and not at the flattest grade between inlets.',
        'A single grate at an underpass sag with no flankers.',
        'Ignoring bypass from the upstream block when sizing the sag.'
      ],
      tools: ['inlet', 'tc'],
      refs: ['hec-22', 'hdm-10-4', 'hdm-10-4-pond', 'hdm-10-5', 'hdm-10-6', 'hdm-4-6'],
      see: ['criteria', 'rational', 'storm-drain', 'ord']
    },
    {
      id: 'storm-drain', phase: 'road', title: 'Storm drain pipes and the hydraulic grade line',
      blurb: 'Trunk lines, laterals, manholes and the HGL check.',
      plain: 'Once inlets catch the water, pipes carry it to an outfall. You size each run for the design storm, keep the water moving fast enough to stay clean, and then compute the hydraulic grade line (HGL), the level water would rise to in each inlet and manhole, starting from the water level at the outfall and working upstream.',
      steps: [
        ['Lay out the trunk and laterals', 'Follow the road, avoid utilities, keep runs straight between access points, find a real outfall.'],
        ['Locate utilities early', 'Get SUE data and plot crossings on the profile. Clash detection is expected.'],
        ['Size each run for the design flow', 'Rational method, carrying tc downstream. Start with pipes flowing full at the pipe slope (Manning).'],
        ['Set inverts and cover', 'Match crowns or use the district\'s preferred drop at structure changes. Check minimum cover and constructability.'],
        ['Set the starting water level at the outfall', 'The receiving channel\'s level in the same storm, or the pipe crown or critical depth for a free outfall. State the assumption.'],
        ['Compute the HGL upstream', 'Friction loss in each run plus junction, bend and entrance losses at each structure.'],
        ['Compare the HGL to every inlet and manhole', 'Keep it below the gutter or inlet throat for the design storm. Where it could rise above a manhole cover, the cover must be secured.'],
        ['Run the 100-year check', 'Show ponding limits and overflow paths, including the effect of the stream\'s 100-year tailwater.'],
        ['Tabulate and draw', 'Storm drain computation table and plan-profile sheets with the HGL drawn.']
      ],
      criteria: [
        ['Minimum pipe size', 'Department minimum diameter for trunk lines and laterals is 18 inches. Some designers prefer 24.', 'HDM', 'hdm-10-7'],
        ['Velocity', 'No less than 3 fps and no greater than about 12 fps in the conduit network.', 'HDM', 'hdm-10-2'],
        ['Maximum access hole spacing', '12 to 24 in. pipe: 300 ft. 27 to 36 in.: 375 ft. 39 to 54 in.: 450 ft. 60 in. and larger: 900 ft.', 'HDM', 'hdm-10-7'],
        ['HGL above a cover', 'If the hydraulic grade line could rise above the access hole cover, the cover must be secured.', 'HDM', 'hdm-10-7'],
        ['Junction angles', 'Acute-angle junctions reduce head loss and pass debris more easily; use where practical.', 'HDM', 'hdm-10-7'],
        ['Check flood', '1% AEP (100-year) is the check flood for storm drains.', 'HDM', 'hdm-10-2'],
        ['Design storm', 'From Table 4-2; systems draining sag points: minimum 50-year.', 'PDP', 'pdp-7-7'],
        ['Self-cleaning and clashes', 'Maintain minimum self-cleaning velocity; perform clash detection with existing and proposed utilities.', 'PDP', 'pdp-7-7'],
        ['HGL target', 'Keeping the design HGL below the gutter flow line (many districts want a set margin below it) is common practice. Get the district\'s number.', 'Practice', null],
        ['Documentation', 'Schematic of trunk lines, laterals, inlets and outfall; hydraulic computations with all allowables; plan-profile with HGL; flow arrows; outfall information.', 'HDM', 'hdm-3-5-tables']
      ],
      watch: [
        'Assuming a free outfall into a channel that is full in the design storm.',
        'Pipes that get smaller going downstream.',
        'An HGL that looks fine because junction losses were left at zero.',
        'Trunk line drawn through a water main or duct bank found at 90%.'
      ],
      tools: ['inlet', 'tc', 'est'],
      refs: ['hdm-10-2', 'hdm-10-7', 'hdm-3-5-tables', 'pdp-7-7'],
      see: ['inlets', 'outfalls', 'ord', 'swmm', 'pump']
    },
    {
      id: 'ditches', phase: 'road', title: 'Roadside ditches and channels',
      blurb: 'Depth, capacity and whether the lining will hold.',
      plain: 'On roads without curbs, ditches carry the water. Each ditch must hold the design flow without flooding the road, drain the pavement base, be safe for a car that leaves the road, and not erode. You check capacity with Manning\'s equation and check the lining by comparing the water\'s shear stress with what the lining can take.',
      steps: [
        ['Make a roadside plan', 'Find the high points, the outlets and each ditch reach. Keep diversions short.'],
        ['Set the cross section', 'Side slopes from the Roadway Design Manual (safety), bottom width and depth from the corridor model.'],
        ['Set grades', 'Enough slope to avoid standing water and silt; not so much that the ditch scours.'],
        ['Compute flow to each reach', 'Rational method, accumulating area along the ditch.'],
        ['Compute normal depth', 'Manning\'s equation at each station or reach for the design flow. Compare with available depth.'],
        ['Check the lining', 'Shear stress on the bed against the permissible shear of grass, mat, riprap or concrete.'],
        ['Fix the reaches that fail', 'Tougher lining, flatter grade, drop structures, wider bottom or flatter side slopes.'],
        ['Check driveway pipes and ditch blocks', 'Each driveway culvert is a small culvert with its own headwater.'],
        ['Check the outlet', 'What happens where the ditch leaves the right-of-way or enters a stream?']
      ],
      criteria: [
        ['Design storm', 'Channel design frequency should match the storm drain frequency (Table 4-2 puts roadside ditches with inlets and drain pipe).', 'PDP', 'pdp-7-7'],
        ['Safety', 'Ditches must meet Roadway Design Manual shape requirements. If they cannot, enclose the flow in a storm drain.', 'HDM', 'hdm-7-3'],
        ['Lining check', 'Lining is acceptable when the maximum shear stress on the bed is less than the permissible shear stress of the lining.', 'HDM', 'hdm-7-3'],
        ['Grass permissible shear', 'Retardance class A 3.70, B 2.10, C 1.00, D 0.60, E 0.35 lb/ft².', 'HDM', 'hdm-7-3'],
        ['Other linings', 'Jute net 0.45, synthetic mat 2.00, 12-in. rock 5.00 lb/ft² (see the manual table for the full list).', 'HDM', 'hdm-7-3'],
        ['Procedure', 'Six steps: roadside plan, section geometry, initial grades, capacity check, lining, outlets and downstream effects.', 'HDM', 'hdm-7-3'],
        ['Freeboard', 'The manual sets no single freeboard number for roadside ditches. FHWA HEC-15 suggests 0.5 ft as a minimum in many cases. Confirm with the district.', 'Practice', null],
        ['Documentation', 'Cross sections and profile, n-values, method or program, water surface and velocity for design and check floods, existing channel analysis if improved.', 'HDM', 'hdm-3-5-tables']
      ],
      watch: [
        'Checking only one "typical" section of a ditch that changes grade and flow along its length.',
        'Grass lining on a steep grade that cannot hold until the grass establishes.',
        'A ditch that outfalls onto private land where no ditch existed before.'
      ],
      tools: ['ditch', 'xs', 'tc'],
      refs: ['hdm-7', 'hdm-7-3', 'hdm-3-5-tables', 'pdp-7-7'],
      see: ['rational', 'outfalls', 'culverts']
    },
    {
      id: 'outfalls', phase: 'road', title: 'Outfalls and erosion protection',
      blurb: 'Where the water leaves, and what it does when it gets there.',
      plain: 'Every system ends somewhere. A good outfall has the right to discharge there, a known water level to design against, and protection so the outflow does not dig a hole. Outfalls cause more claims and redesigns than any pipe size.',
      steps: [
        ['Confirm the outfall is legal and available', 'Inside right-of-way or an easement, to an existing watercourse. New easements must be requested early.'],
        ['Check you are not moving water', 'Do not divert drainage from one watershed to another or concentrate flow onto a neighbor.'],
        ['Find the tailwater', 'The receiving water\'s level for the design storm and for the 100-year.'],
        ['Compute outlet velocity', 'Compare with what the channel soil and lining can take.'],
        ['Choose protection', 'Cutoff or toe wall, concrete or rock riprap apron, flatter slope, or an energy dissipator where velocity is high.'],
        ['Check the channel downstream', 'Capacity and stability until the project\'s effect disappears.'],
        ['Coordinate the connection', 'Tying into a city, county or drainage district system needs their agreement and often their criteria.'],
        ['Check for waters of the U.S.', 'An outfall structure or riprap in a stream can need a USACE permit.']
      ],
      criteria: [
        ['Excessive outlet velocity', 'As a general rule anything over 12 fps is considered excessive, subject to judgment on local soil conditions.', 'HDM', 'hdm-8-2'],
        ['Protection options', 'Cutoff walls, concrete or riprap aprons, slope adjustment, and energy dissipation devices such as stilling or riprap basins.', 'HDM', 'hdm-8-2'],
        ['Effect on others', 'Define upstream and downstream water surfaces until the new facility\'s effects match pre-project conditions; the project must not cause flooding in the design event.', 'HDM', 'hdm-4-3'],
        ['Easements', 'Identify drainage easement needs during final hydraulic design and feed them to right-of-way.', 'PDP', 'pdp-7-7'],
        ['Storm drain outfall records', 'Outfall considerations and information are kept in the permanent file.', 'HDM', 'hdm-3-5-tables'],
        ['Development draining to TxDOT', 'TxDOT\'s parallel drainage systems are not intended to serve new development. Districts publish their own rules for connections.', 'TxDOT', 'hou-dev'],
        ['Dissipator design', 'FHWA HEC-14 is the standard reference for energy dissipators and riprap aprons.', 'Federal', 'hec-14']
      ],
      watch: [
        'An outfall pipe that ends at the right-of-way line pointed at a fence.',
        'Riprap sized by habit, not by velocity.',
        'Tailwater assumed at the pipe invert when the creek runs bank-full in a 5-year storm.'
      ],
      tools: ['culvert2', 'ditch', 'cost'],
      refs: ['hec-14', 'hdm-8-2', 'hdm-4-3', 'pdp-7-7', 'connections', 'hou-dev'],
      see: ['storm-drain', 'culverts', 'permits', 'detention']
    },
    {
      id: 'detention', phase: 'road', title: 'Detention and storm water management',
      blurb: 'When added pavement means you must hold water back.',
      plain: 'More pavement sends more water downstream, faster. If that would raise flood levels for someone else, the usual fix is detention: a pond or oversized ditch that stores the extra water and lets it out slowly. TxDOT has no blanket detention rule; you show impact or no impact, and mitigate where there is one.',
      steps: [
        ['Compute existing and proposed flows at each outfall', 'Same method and storm for both. Hydrograph method if storage is involved.'],
        ['Decide whether there is an adverse impact', 'Compare peak flow and, where it matters, water surface at the receiving channel and at downstream properties.'],
        ['Try to avoid the impact first', 'Reduce diverted area, keep overland flow lengths, use ditch storage.'],
        ['Size the storage', 'Route the proposed hydrograph through a trial pond until the peak out is no more than existing for each storm checked.'],
        ['Design the outlet', 'Orifice or restrictor pipe for the low storms, weir or overflow for the big ones, with an emergency path.'],
        ['Check the pond in the 100-year', 'Water level, freeboard, where overflow goes, and whether tailwater backs into the pond.'],
        ['Check for dam safety and groundwater', 'Embankments that impound water can fall under state dam rules; high groundwater takes away storage.'],
        ['Plan maintenance access', 'A pond nobody can reach fills with silt.'],
        ['Add water quality measures where required', 'Edwards Aquifer zones, MS4 areas and some 401 certifications require permanent treatment.']
      ],
      criteria: [
        ['Policy', 'The amount of storage is left to engineering judgment: balance the risk of impact against the cost of storm water quantity control.', 'HDM', 'hdm-13-4'],
        ['Method', 'Use the hydrograph method whenever a project affects or is affected by a detention or retention pond.', 'HDM', 'hdm-4-7'],
        ['No adverse effect', 'The project must not negatively affect existing facilities upstream, neighboring or downstream.', 'HDM', 'hdm-4-3'],
        ['Routing', 'Detention and retention routing is covered under reservoir versus channel routing in the hydrograph method.', 'HDM', 'hdm-4-13'],
        ['Plan sheets', 'Detention or retention facility details are part of the drainage plan set.', 'PDP', 'pdp-7-7-9'],
        ['Stormwater management', 'Gravity systems where feasible; discharge controls such as outlet controls and retention to manage quantity and quality.', 'PDP', 'pdp-7-7'],
        ['Local rules', 'Cities, counties and drainage districts often have their own detention rates. They apply where you discharge to their system, by agreement.', 'Practice', null],
        ['Bentley tools', 'TxDOT has been reviewing PondPak for detention ponds; ask the district what it accepts.', 'TxDOT', 'hh-update']
      ],
      watch: [
        'Using Rational peaks to size a pond.',
        'A pond that works for the 100-year but lets the 2-year pass through bigger than before.',
        'Counting detention volume as floodplain fill mitigation. They are different things.'
      ],
      refs: ['hec-22', 'hdm-13-4', 'hdm-4-7', 'hdm-4-13', 'pdp-7-7', 'hou-dev'],
      see: ['hydrograph', 'swmm', 'outfalls', 'permits']
    },
    {
      id: 'pump', phase: 'road', title: 'Depressed roadways and pump stations',
      blurb: 'Underpasses with nowhere for water to go.',
      plain: 'A depressed roadway or underpass is a bathtub: when the drain is overwhelmed, water has no way out. They get a bigger design storm, and if gravity cannot drain them, a pump station. TxDOT\'s guidance is to avoid pump stations whenever a gravity solution exists.',
      steps: [
        ['Look hard for a gravity outfall', 'A site visit is expected before a pump station is accepted. Start any right-of-way or easement early.'],
        ['Keep outside water out', 'Intercept runoff at the top of the ramps so only the depressed section drains to the low point.'],
        ['Size inlets and pipes for the higher design storm', 'See criteria.'],
        ['Add flanking inlets at the sag', 'And an overflow or storage plan for the 100-year.'],
        ['If pumping: build the inflow hydrograph', 'Storage in the wet well and pipes against pump capacity (mass curve routing).'],
        ['Select pumps and cycling', 'Number, capacity, on and off levels, backup power.'],
        ['Document', 'Stage-storage curve, pump curves, switch levels, total dynamic head.']
      ],
      criteria: [
        ['Inlets for depressed roadways, main lanes', '2% AEP (50-year).', 'HDM', 'hdm-4-6'],
        ['Inlets for depressed roadways, other highways', 'Recommended 4% AEP (25-year), option 2%.', 'HDM', 'hdm-4-6'],
        ['No overflow relief', 'Storm drains with no overflow relief should be designed for the 2% AEP event.', 'HDM', 'hdm-4-6'],
        ['Avoid pump stations', 'Use gravity where feasible; pump only where gravity is impossible or not economical. Design evacuation routes to drain by gravity if possible.', 'PDP', 'pdp-7-7'],
        ['Pump station documentation', 'Stage-storage curve, pump performance curves, design and attenuated peak flows, maximum allowable headwater, switch-on and cut-off elevations, sump dimensions, head loss and total dynamic head.', 'HDM', 'hdm-3-5-tables'],
        ['Manual chapter', 'Pump stations are HDM Chapter 11.', 'HDM', 'hdm-org']
      ],
      watch: [
        'Letting frontage road runoff drain into the underpass.',
        'One pump, no backup, no generator.',
        'No answer for "what happens in the 100-year".'
      ],
      tools: ['inlet'],
      refs: ['hdm-4-6', 'pdp-7-7', 'hdm-3-5-tables', 'hdm-org'],
      see: ['inlets', 'storm-drain', 'criteria']
    },

    /* ------------------------------------------------------- CROSS DRAINAGE */
    {
      id: 'culverts', phase: 'cross', title: 'Culverts: HDS-5 and HY-8',
      blurb: 'Headwater, tailwater, outlet velocity and overtopping.',
      plain: 'A culvert passes a stream under the road. Water backs up on the upstream side (headwater) until there is enough push to get the flow through. You pick the size so headwater stays below the road for the design storm, the 100-year does not hurt anyone, and the water leaving the pipe does not erode the channel. HY-8 is FHWA\'s free program for this, built on the HDS-5 method.',
      steps: [
        ['Gather the site data', 'Design and 100-year flows, upstream and downstream inverts, length, skew, roadway profile and low point, channel section and slope downstream.'],
        ['Set the allowable headwater', 'Below the roadway for the design storm, and low enough that upstream property and the watershed divide are safe.'],
        ['Get the tailwater', 'Normal depth in the downstream channel (a channel section in HY-8) or a rating from HEC-RAS.'],
        ['Pick a trial size', 'The manual gives a quick first estimate; then choose barrels of standard sizes.'],
        ['Run HY-8', 'Enter flows, tailwater, roadway and culvert data. Read headwater for inlet and outlet control, which one governs, and outlet velocity.'],
        ['Adjust the design', 'Add barrels or size if headwater is too high; shrink if it is far below allowable. Consider improved inlets if inlet control governs.'],
        ['Build the performance curve', 'Headwater and velocity over the full range of flows, through overtopping.'],
        ['Compare existing and proposed at the 100-year', 'Required at a minimum. Show the change in headwater.'],
        ['Design the ends', 'Headwalls, wingwalls, safety end treatments in the clear zone, and outlet protection.'],
        ['Decide if it is a bridge-class culvert', 'If so it gets a hydraulic data sheet and bridge-level analysis.']
      ],
      criteria: [
        ['Design storm', 'From Table 4-2 by functional class: see Design criteria.', 'HDM', 'hdm-4-6'],
        ['Allowable headwater', 'For the design flow, headwater must stay below the roadway so the road remains passable.', 'HDM', 'hdm-8-2'],
        ['100-year headwater change', 'The allowable change in headwater for the 1% AEP should be limited to 1.0 foot if at all practicable.', 'HDM', 'hdm-8-2'],
        ['Watershed divides', 'Should be higher than the design headwater; if not, use shorter culverts or training dikes.', 'HDM', 'hdm-8-2'],
        ['Minimum velocity', '3 fps recommended to limit sediment deposition.', 'HDM', 'hdm-8-2'],
        ['Outlet velocity', 'Over 12 fps is generally considered excessive, subject to judgment on soil conditions.', 'HDM', 'hdm-8-2-proc'],
        ['Analysis', 'Use a computer program or spreadsheet for design; hand methods and nomographs are for preliminary estimates only.', 'HDM', 'hdm-8-2-proc'],
        ['Performance curve', 'Develop headwater and outlet velocity across the range of flows; at minimum analyze the 1% AEP for existing and proposed.', 'HDM', 'hdm-8-2-proc'],
        ['Bridge-class culvert', 'Total span of 20 feet or more: treat as a bridge-class culvert and analyze as a bridge.', 'PDP', 'pdp-7-7'],
        ['Multiple barrels', 'Keep barrels uniform. Where debris may block the entrance a clear-span bridge may work better.', 'HDM', 'hdm-8-2'],
        ['ORD is not the culvert calculator', 'As of April 2025 TxDOT reported that ORD Drainage and Utilities gives different culvert results than HY-8 and should not be used for culvert analysis.', 'TxDOT', 'hh-update'],
        ['Documentation', 'Design criteria, computations, headwater and velocities for design and check floods, distance upstream of backwater effect, magnitude and frequency of the overtopping flood.', 'HDM', 'hdm-3-5-tables']
      ],
      watch: [
        'Tailwater left at zero. Outlet control and outlet velocity are both wrong then.',
        'Raising the road profile over a culvert without checking the new 100-year headwater upstream.',
        'Extending an existing culvert for widening and assuming capacity is unchanged.',
        'No overtopping analysis. Reviewers want to know which flood goes over the road.'
      ],
      tools: ['culvert', 'culvert2', 'tc', 'est'],
      refs: ['hdm-8-2', 'hdm-8-2-proc', 'hdm-8-3', 'hdm-4-6', 'hdm-3-5-tables', 'bcc-hds', 'fhwa-sw', 'fhwa-hy8'],
      see: ['criteria', 'outfalls', 'bridges', 'fema', 'plans']
    },
    {
      id: 'bridges', phase: 'cross', title: 'Bridge hydraulics and scour',
      blurb: 'Opening size, backwater, low chord and scour.',
      plain: 'A bridge squeezes the flood through an opening. You size the opening so the design flood passes under the low chord with room to spare, the rise upstream (backwater) is acceptable, velocities through the opening are close to natural, and the foundations survive scour. Bridges are modeled in HEC-RAS and reviewed by DES-HYD.',
      steps: [
        ['Set the design flood and gather flows', 'By functional class, plus 100-year and the scour floods.'],
        ['Build the existing-condition model', 'From the FEMA effective model where one exists, or new survey. See HEC-RAS 1D.'],
        ['Lay out trial bridges with the bridge engineer', 'Length, span arrangement, bent locations and skew, low chord, abutment type and header slopes.'],
        ['Model the proposed bridge', 'Compare water surface and velocity with existing for the design flood and the 100-year.'],
        ['Check the low chord', 'Design high water must not touch it. Add freeboard, more on streams that carry drift.'],
        ['Check backwater and velocity', 'Against risk to the road and neighbors and against FEMA limits.'],
        ['Look at the overtopping flood', 'Where the road overtops, how often, and how far flow runs along the embankment.'],
        ['Do the scour analysis', 'Contraction, pier and abutment scour by FHWA HEC-18 using TxDOT\'s scour guide and spreadsheet.'],
        ['Decide whether 1D is good enough', 'Skewed crossings, wide floodplains, multiple openings and bends may call for 2D. Talk to DES-HYD.'],
        ['Prepare the hydraulic data sheet', 'One per bridge and bridge-class culvert.']
      ],
      criteria: [
        ['Design storm', 'From Table 4-2. Freeways: 2% AEP. See Design criteria.', 'HDM', 'hdm-4-6'],
        ['Low chord', 'Design high water must not impinge on the low chord. The design flow may not inundate the roadway; larger floods may.', 'HDM', 'hdm-9-3'],
        ['Freeboard', 'Low chord equals design water surface plus freeboard. The page gives no single number; debris-prone streams warrant more. Get the district and DES-HYD expectation.', 'HDM', 'hdm-9-3'],
        ['Off-system replacements', 'Generally match the existing low chord unless a risk assessment says otherwise.', 'HDM', 'hdm-9-3'],
        ['Backwater', 'Allowable backwater is set by flood damage risk to the highway and adjacent property and by FEMA floodplains.', 'HDM', 'hdm-9-3'],
        ['Velocity', 'Through-bridge velocity should generally replicate the natural channel.', 'HDM', 'hdm-9-3'],
        ['Skew and bents', 'Standard skews are 15, 30 and 45 degrees. Align bents with flood flow; keep them out of the low-flow channel where avoidable.', 'HDM', 'hdm-9-3'],
        ['Flow along the embankment', 'Should generally not exceed about 800 ft.', 'HDM', 'hdm-9-3'],
        ['Scour', 'Scour analysis is required for new bridges, replacements and widenings. Take scour calculations and stream stability questions to the Geotechnical Manual and the Bridge Division Geotechnical Section.', 'HDM', 'hdm-9-3'],
        ['Scour tools', 'TxDOT recommends its Scour Analysis Spreadsheet. The FHWA Hydraulic Toolbox is acceptable. The HEC-RAS scour routine is not recommended.', 'TxDOT', 'hh-update'],
        ['Modeling', 'TxDOT recommends computer programs for bridge backwater; HEC-RAS is the most common model in Texas.', 'PDP', 'pdp-7-7-9'],
        ['Hydraulic data sheet', 'Each bridge and bridge-class culvert must have its own.', 'PDP', 'pdp-7-7-9'],
        ['Coastal bridges', 'Tidal and surge crossings follow HDM Chapter 15, not riverine methods alone. It recommends at least one foot of freeboard for coastal bridges, and two feet where the design rests on a Level 1 analysis.', 'HDM', 'hdm-15']
      ],
      watch: [
        'A longer bridge on a higher profile that still blocks more floodplain because the approach fill grew.',
        'Bents skewed to the roadway instead of to the flood flow.',
        'Scour computed from a cross section the software picked, not the one you chose.',
        'Sag vertical curve at the bridge where drift collects.'
      ],
      refs: ['hdm-9', 'hdm-9-3', 'hdm-9-4', 'hdm-4-6', 'pdp-7-7-9', 'hh-update', 'hdm-15'],
      see: ['hecras-1d', 'hecras-2d', 'fema', 'plans']
    },
    {
      id: 'hecras-1d', phase: 'cross', title: 'HEC-RAS 1D models',
      blurb: 'Building, checking and comparing steady-flow river models.',
      plain: 'HEC-RAS computes water surface along a stream from cross sections. For a road project you build (or obtain) a model of the stream as it is today, add the proposed bridge or culvert, and compare the two. The comparison, not the absolute elevation, is what proves no harm.',
      steps: [
        ['Start from the right base', 'In a FEMA Zone AE, get the effective model. Otherwise build new geometry from survey and LiDAR.'],
        ['Set projection and datum', 'Same horizontal system as the design files; one vertical datum throughout.'],
        ['Lay out the reach and cross sections', 'Perpendicular to flow, left to right looking downstream, covering the whole floodplain, far enough up and downstream.'],
        ['Place the bridge sections', 'Section downstream where flow has re-expanded, sections just outside each face, and one upstream before flow contracts.'],
        ['Set roughness', 'Manning n by channel and overbank from the field visit and aerials. Document the source.'],
        ['Mark ineffective flow and levees', 'Areas that hold water but do not convey it, especially beside bridge and culvert openings.'],
        ['Code the structure', 'Deck, low chord, piers, abutments, culvert barrels. Choose the low-flow and high-flow methods on purpose.'],
        ['Enter flows and boundary conditions', 'All AEPs; flow changes at tributaries; downstream boundary from a known water surface or normal depth far enough away not to matter.'],
        ['Run and read every warning', 'Check the summary of errors, warnings and notes, the profile plot, and conveyance jumps between sections.'],
        ['Build the plan sequence', 'Effective (or existing), corrected effective, proposed. Same flows and boundaries in each.'],
        ['Tabulate the comparison', 'Water surface and velocity at each section, existing against proposed, for the design flood and the 100-year.'],
        ['Package the model', 'Project files, a readme of plans and geometry names, and the cross section location map.']
      ],
      criteria: [
        ['Updating old models', 'Convert HEC-2 or WSPRO models to HEC-RAS. Revised and unrevised base flood elevations must match within 0.5 foot at the bounding cross sections.', 'HDM', 'hdm-5-5'],
        ['Corrected effective', 'Fix errors in the effective model (bad flows, bad survey, missing bridges) and label it "corrected effective". Give the FPA a copy.', 'HDM', 'hdm-5-5'],
        ['No effective model available', 'Build new and match published BFEs within 0.10 ft where the FIS lists them (0.5 ft where only the map shows them); label it "replacement effective".', 'HDM', 'hdm-5-5'],
        ['Not using the FEMA model', 'Explain why in the H&H report and on the plan sheet. Having only paper data is not an acceptable reason.', 'HDM', 'hdm-5-5'],
        ['Tie-in', 'The study reach must tie into the full model so water surface and velocity match at both ends.', 'HDM', 'hdm-5-5'],
        ['Extent of comparison', 'Carry the comparison until proposed matches existing.', 'HDM', 'hdm-4-3'],
        ['What goes on the plans', 'Plan showing HEC-RAS cross section locations; velocities and backwater for design and check floods.', 'HDM', 'hdm-3-5-tables'],
        ['Coefficients at structures', 'HEC-RAS guidance: contraction and expansion of 0.1 and 0.3 for gradual transitions, 0.3 and 0.5 at typical bridge sections.', 'Federal', 'hec-ras'],
        ['Record the version', 'Results can shift between HEC-RAS versions. Use the version agreed with the district and note it in the report.', 'Practice', null]
      ],
      watch: [
        'Existing and proposed plans with different flows or boundary conditions.',
        'A downstream boundary so close that it controls the answer at the bridge.',
        'No ineffective flow areas at the bridge, so the model conveys water through the embankment shadow.',
        'Cross sections that do not reach high ground, so the model builds a vertical wall.'
      ],
      refs: ['hdm-5-5', 'hdm-9-4', 'hdm-3-5-tables', 'hdm-4-3', 'hec-ras', 'ras-trouble', 'ras-stability'],
      see: ['bridges', 'hecras-2d', 'fema', 'report']
    },
    {
      id: 'hecras-2d', phase: 'cross', title: 'HEC-RAS 2D and other 2D models',
      blurb: 'When one-direction flow is the wrong assumption.',
      plain: 'A 1D model assumes water moves in one direction along the stream. That fails where flow spreads sideways: wide flat floodplains, roads running along a river, several openings sharing one flood, sharp bends, urban overland flooding. A 2D model computes flow direction on a mesh. It is more work, needs better terrain, and needs agreement up front.',
      steps: [
        ['Agree on the approach first', 'The manual calls 2D highly specialized and says to consult the Hydraulics Branch. Get DES-HYD and district buy-in before building.'],
        ['Check with the FPA', 'If the effective FEMA study is 1D, ask how a 2D analysis will be used for floodplain compliance.'],
        ['Prepare the terrain', 'LiDAR merged with channel survey and bathymetry. LiDAR does not see below water.'],
        ['Build the mesh', 'Coarse cells in open floodplain, finer near the channel and structures. Add breaklines along road crowns, levees, channel banks and embankments.'],
        ['Assign roughness from land cover', 'By region, calibrated where data exists.'],
        ['Add structures', 'Bridges, culverts and weirs as connections inside the 2D area or as 1D/2D links.'],
        ['Set boundaries', 'Inflow hydrographs upstream, stage or normal depth downstream, far from the area of interest.'],
        ['Choose time step and equations', 'Small enough for stability; test whether the full momentum equations change the answer near structures.'],
        ['Run existing, then proposed', 'Change only what the project changes: terrain, structures and breaklines.'],
        ['Check the results', 'Volume balance, stable depths, sensible velocities, high water marks or gage data if available, and a mesh sensitivity test.'],
        ['Map the differences', 'Water surface difference and velocity difference grids are the key exhibits.']
      ],
      criteria: [
        ['TxDOT position', 'Two-dimensional techniques are highly specialized: contact the Design Division Hydraulics Branch for consultation.', 'HDM', 'hdm-9-4-2d'],
        ['Training', 'TxDOT offers DES 800 (2D hydraulic modeling of rivers at highway encroachments) and DES 624 (1D/2D HEC-RAS).', 'TxDOT', 'hh-update'],
        ['Common software', 'HEC-RAS 2D and FHWA\'s SRH-2D (run through SMS) are the usual choices for highway crossings. Confirm which the district accepts.', 'Practice', null],
        ['No harm still applies', 'The same test as 1D: no negative effect on existing facilities upstream, neighboring or downstream.', 'HDM', 'hdm-4-3'],
        ['FEMA', 'A 2D design model does not replace the effective model for NFIP compliance unless the FPA and FEMA accept it.', 'Practice', null]
      ],
      watch: [
        'Cell faces that do not follow the road crown, so the model leaks through an embankment.',
        'A time step chosen for speed that makes the solution unstable or smears the peak.',
        'Comparing 2D proposed against 1D existing.',
        'Showing depth maps but no difference maps.'
      ],
      refs: ['hdm-9-4-2d', 'hdm-9-4', 'hh-update', 'hec-ras', 'fhwa-sw', 'ras-2d-step', 'ras-2d-options'],
      see: ['hecras-1d', 'bridges', 'swmm', 'fema']
    },
    {
      id: 'swmm', phase: 'cross', title: 'SWMM models',
      blurb: 'Dynamic storm drain and urban flooding analysis.',
      plain: 'SWMM (EPA\'s Storm Water Management Model, and commercial versions built on it) routes hydrographs through pipes, ditches, ponds and streets over time. Use it when the steady Rational and HGL approach cannot answer the question: tailwater that rises and falls, storage in the system, pipes that surcharge and spill to the street, or detention that interacts with the storm drain.',
      steps: [
        ['Confirm SWMM is the right tool and is accepted', 'Ask the district which engine and version it accepts and whether it wants a meeting before modeling.'],
        ['Define the model extent', 'Far enough downstream that the boundary does not drive results; include off-site areas that share the system.'],
        ['Build subcatchments', 'Area, imperviousness, width or flow length, slope, and infiltration (curve number or Green-Ampt).'],
        ['Enter rainfall', 'Atlas 14 design storms as time series, with the same pattern used elsewhere in the project.'],
        ['Build the network', 'Junctions with rim and invert, conduits with shape, length, roughness and losses, storage nodes with stage-area curves, outlets, orifices, weirs, pumps.'],
        ['Represent the street', 'For flooding questions add the surface as a second path (dual drainage) so water leaving a manhole has somewhere to go.'],
        ['Set the outfall boundary', 'Fixed stage, tide, or a stage time series from the receiving stream model.'],
        ['Use dynamic wave routing', 'It is the option that handles backwater, surcharge and reverse flow. Pick a short routing time step.'],
        ['Check continuity errors', 'Runoff and routing continuity should be small; investigate anything more than a few percent.'],
        ['Compare existing and proposed', 'Peak HGL at nodes, flooding volume and duration, peak flow and stage at outfalls.'],
        ['Reconcile with the Rational design', 'Explain where and why the two differ.'],
        ['Package files and a model log', 'Input files, version, and a list of scenarios.']
      ],
      criteria: [
        ['TxDOT review training', 'TxDOT\'s drainage review training includes a module on reviewing EPA SWMM models, starting fiscal year 2026.', 'TxDOT', 'hh-update'],
        ['Houston District developments', 'Accepted software for development submittals: HEC-HMS, XP-SWMM, EPA SWMM, and HEC-RAS where applicable. Contact district hydraulics before using routing software.', 'TxDOT', 'hou-dev'],
        ['When a hydrograph is required', 'Any project affecting or affected by detention needs a hydrograph method.', 'HDM', 'hdm-4-7'],
        ['Check flood', 'The 100-year evaluation of a storm drain looks at overflow paths and tailwater effects, which is what a dynamic model shows.', 'HDM', 'hdm-4-6'],
        ['ORD options', 'TxDOT has been reviewing Bentley CivilStorm for unsteady storm drain analysis inside the ORD environment.', 'TxDOT', 'hh-update'],
        ['Continuity', 'Keeping continuity error within a few percent is a widely used quality check from the SWMM documentation.', 'Practice', null]
      ],
      watch: [
        'Kinematic wave routing on a flat system with backwater. It cannot see it.',
        'Flooded water that vanishes from the model at a node instead of ponding and returning.',
        'Subcatchment width used as a tuning knob with no note.',
        'A model nobody else can open because the version and scenario names were not recorded.'
      ],
      refs: ['hh-update', 'hou-dev', 'hdm-4-7', 'hdm-4-6', 'swmm', 'swmm-manual'],
      see: ['storm-drain', 'detention', 'hydrograph', 'hecras-2d']
    },

    /* --------------------------------------------------- FLOODPLAIN & PERMITS */
    {
      id: 'fema', phase: 'flood', title: 'FEMA floodplains, FPA notification and CLOMR/LOMR',
      blurb: 'What TxDOT owes the floodplain administrator, and when FEMA gets involved.',
      plain: 'If the project touches a FEMA Special Flood Hazard Area, you analyze the effect on the base (100-year) flood and send the results to the local Floodplain Administrator (FPA). TxDOT, as a state agency, notifies the FPA; it does not ask the FPA for a permit or approval. A CLOMR or LOMR through FEMA is needed only in a few cases, and DES-HYD must be consulted first.',
      steps: [
        ['Find the flood zone on the current FIRM', 'Zone A (no elevations), AE (elevations), AE with floodway, AH, AO, or coastal V zones.'],
        ['Contact the FPA early', 'Make sure the actual FPA is involved; it is not always the city engineer.'],
        ['Get the effective model and FIS', 'From the FPA or FEMA. Ask DES-HYD for ordering help if needed.'],
        ['Build the model sequence', 'Effective, updated if needed, corrected effective, proposed.'],
        ['Compare proposed with corrected effective at the 100-year', 'Rise or no rise, where, and whether it stays inside TxDOT right-of-way.'],
        ['If there is a floodway, do the no-rise study', 'Work in a regulatory floodway needs a no-rise analysis.'],
        ['If a rise leaves the right-of-way, redesign or escalate', 'A larger opening is often preferable. Otherwise talk to DES-HYD about the CLOMR conditions.'],
        ['Send the FPA Notification', 'As soon as hydraulic design is complete, and no later than submission for letting.'],
        ['Put the required notes and data on the plans', 'And include the floodplain discussion in the report.'],
        ['After construction', 'If a CLOMR was issued, follow with the LOMR.']
      ],
      criteria: [
        ['When to notify', 'FPA Notification is required no later than when the project is submitted for letting, and should be done as soon as hydraulic design is complete.', 'HDM', 'hdm-5-6-fpa'],
        ['What to send', 'Plan sheets, all hydrologic and hydraulic analyses and reports, and electronic copies of the models, to each FPA involved.', 'HDM', 'hdm-5-6-fpa'],
        ['Wording of the letter', 'State that the information is "for the FPA\'s floodplain records". Do not ask for concurrence, approval or consent.', 'HDM', 'hdm-5-6-fpa'],
        ['Zone A', 'Full H&H analysis and FPA coordination are required whether the BFE rises, falls or stays the same. A rise beyond the right-of-way needs FPA discussion and must not damage property.', 'HDM', 'hdm-5-5'],
        ['Zone AE with floodway', 'Obtain the floodway model; a no-rise study is required for work in a floodway.', 'HDM', 'hdm-5-5'],
        ['Structure well clear of the floodway', 'If the whole structure is well outside the floodway and above the BFE, a prominent plan note may replace the analysis.', 'HDM', 'hdm-5-5'],
        ['When TxDOT prepares a CLOMR', 'Only in limited cases: a floodway encroachment that raises the BFE outside TxDOT right-of-way; rise outside the right-of-way beyond what remains of the cumulative 1-foot allowance in a Zone AE; significant floodplain expansion in very flat areas; major channel relocation outside the right-of-way; certain relief structure situations.', 'HDM', 'hdm-5-6-clomr'],
        ['DES-HYD first', 'Consult DES-HYD before starting a CLOMR or LOMR. All CLOMRs must be reviewed by DES-HYD before submittal to the FPA.', 'HDM', 'hdm-5-6-clomr'],
        ['CLOMR timing', 'FEMA approval takes about six to twelve months. Build it into the schedule.', 'HDM', 'hdm-5-6-clomr'],
        ['What TxDOT will not file', 'A CLOMR to better define a Zone A, or to redefine a Zone AE because improvements lowered the BFE.', 'HDM', 'hdm-5-6-clomr'],
        ['Federal rule', '23 CFR 650 Subpart A applies to federal-aid projects that encroach on the 100-year floodplain.', 'HDM', 'hdm-2-2'],
        ['Coastal zones', 'In V, VE and coastal A or AE zones consider tide, waves and surge rather than riverine models.', 'HDM', 'hdm-5-5']
      ],
      watch: [
        'A letter asking the FPA to "approve" the project.',
        'Discovering the floodway at 90% plans.',
        'Assuming "no rise" means zero change everywhere. Check every cross section, including downstream.',
        'Scheduling letting without the months a CLOMR takes.'
      ],
      refs: ['hdm-5-4', 'hdm-5-5', 'hdm-5-6-fpa', 'hdm-5-6-clomr', 'hdm-3-5-sfha', 'hdm-2-2', 'fema-msc'],
      see: ['hecras-1d', 'bridges', 'culverts', 'permits', 'report']
    },
    {
      id: 'permits', phase: 'flood', title: 'Permits and environmental coordination',
      blurb: 'USACE 404, TCEQ 401, navigation, aquifer rules and more.',
      plain: 'Drainage work often touches regulated water. The environmental staff usually lead the permits, but the drainage engineer supplies the facts: where fill goes in a stream, how many acres, how the water quality measures work. Know which permits your design triggers so the design can avoid them or the schedule can absorb them.',
      steps: [
        ['Get the waters delineation', 'Ask environmental staff for the limits of streams and wetlands (ordinary high water mark) before finalizing culvert ends and riprap.'],
        ['Compute impacts at each crossing', 'Length and area of fill below ordinary high water, permanent and temporary.'],
        ['Check Section 404', 'Most roadway crossings use Nationwide Permit 14. Larger impacts need an individual permit, which takes much longer.'],
        ['Check Section 401', 'TCEQ water quality certification goes with the 404 permit and can require permanent water quality measures.'],
        ['Check navigable waters', 'Bridges over navigable waters need Coast Guard coordination; work in them falls under the Rivers and Harbors Act.'],
        ['Check the Edwards Aquifer', 'Projects over the recharge or contributing zone follow TCEQ Edwards Aquifer rules and need permanent treatment measures.'],
        ['Check storm water construction permit', 'See SWP3 and construction storm water.'],
        ['Check other owners', 'International Boundary and Water Commission near the Rio Grande, river authorities, drainage and levee districts, railroads, USACE reservoirs and levees (Section 408).'],
        ['Check state dam rules', 'A detention embankment that impounds enough water can be a regulated dam.'],
        ['Feed the environmental document', 'Floodplain encroachments and water impacts must be explained there.']
      ],
      criteria: [
        ['Section 404', 'Discharge of dredged or fill material into waters of the U.S. or wetlands (culverts, piers, riprap, stream relocation) needs USACE authorization.', 'HDM', 'hdm-2-2'],
        ['Small impacts', 'Impacts under 0.10 acre below ordinary high water with no wetlands can often proceed without individual USACE review. Confirm with environmental staff.', 'HDM', 'hdm-2-2'],
        ['Nationwide permits', 'The current Nationwide Permits took effect March 15, 2026 and expire March 15, 2031. NWP 14 (Linear Transportation Projects) was reissued.', 'Federal', 'nwp-2026'],
        ['Section 401', 'Any Section 404 permit needs TCEQ certification that water quality standards will be met, including approved storm water BMPs.', 'HDM', 'hdm-2-2'],
        ['Section 402 / TPDES', 'Storm water discharges from most construction sites need coverage under the TPDES Construction General Permit.', 'HDM', 'hdm-2-2'],
        ['Navigable waters', 'Rivers and Harbors Act (USACE) for work in navigable waters; 23 CFR 650 Subpart H and the Coast Guard for navigation clearances.', 'HDM', 'hdm-2-2'],
        ['Floodplains', 'Executive Order 11988 and 23 CFR 650 Subpart A: consider alternatives that avoid floodplain impacts.', 'HDM', 'hdm-2-2'],
        ['Scour-critical bridges', '23 CFR 650 Subpart C: plans of action and countermeasures.', 'HDM', 'hdm-2-2'],
        ['Navigation coordination timing', 'Coordinate with the Coast Guard and USACE during preliminary design.', 'HDM', 'hdm-3-4'],
        ['Edwards Aquifer, dams, IBWC, Section 408', 'These are outside the HDM page cited here. They are real triggers; confirm the current rules with environmental staff and the agency.', 'Practice', null]
      ],
      watch: [
        'Adding ten feet of riprap at 95% that pushes a crossing over a permit threshold.',
        'Assuming the old culvert\'s footprint is "grandfathered" when the new one is longer.',
        'Temporary work (crossings, cofferdams) left out of the impact numbers.'
      ],
      tools: ['swp3'],
      refs: ['hdm-2-2', 'hdm-3-4', 'nwp-2026', 'tceq-cgp'],
      see: ['fema', 'swp3', 'outfalls', 'detention']
    },
    {
      id: 'swp3', phase: 'flood', title: 'SWP3 and construction storm water',
      blurb: 'Keeping sediment on site while the job is built.',
      plain: 'While the project is under construction, bare soil washes into streams unless controls are in place. Texas regulates this through the Construction General Permit (TXR150000). The plans carry the Storm Water Pollution Prevention Plan (SWP3 or SW3P) layouts and a summary sheet, and the drainage engineer supplies drainage patterns, outfalls and areas.',
      steps: [
        ['Compute disturbed area', 'Total project area and area disturbed, and acres draining to each discharge point.'],
        ['Identify receiving waters', 'Name every stream that receives project runoff and note wetlands.'],
        ['Lay out controls by phase', 'Perimeter controls first, then inlet protection, rock filter dams, construction exits, and stabilization as each area is finished.'],
        ['Check sediment basins', 'Where more than 10 disturbed acres drain to one point, provide a basin or document why it is not feasible.'],
        ['Fill in the summary sheet', 'Nature of the work, sequence, soils, controls, materials stored, responsibilities.'],
        ['Coordinate with the traffic control phasing', 'Drainage must work in every construction phase, not only at the end.'],
        ['Design temporary drainage', 'Temporary pipes, ditches and inlets for each phase, sized for an agreed storm.']
      ],
      criteria: [
        ['Permit', 'TPDES Construction General Permit TXR150000 (TCEQ).', 'HDM', 'hdm-3-5-tables'],
        ['Who needs coverage', 'Disturbing 5 acres or more is a large construction activity; 1 to under 5 acres is a small one. Under 1 acre is not covered unless it is part of a larger common plan. The current permit took effect March 5, 2023.', 'State', 'tceq-cgp'],
        ['Layout sheets show', 'Drainage patterns, slopes after grading, disturbed and undisturbed areas, discharge points, disturbed acres to each discharge point, major BMP locations, surface waters and wetlands, names of receiving waters.', 'HDM', 'hdm-3-5-tables'],
        ['Summary sheet shows', 'Nature of the activity, total area, sequence of soil-disturbing work and BMP installation, controls for tracking and stored materials, other pollutant sources.', 'HDM', 'hdm-3-5-tables'],
        ['Sediment basin trigger', 'State why a basin is not feasible where more than 10 disturbed acres drain to one discharge point.', 'HDM', 'hdm-3-5-tables'],
        ['Timing in design', 'Contribute to the SW3P after roadway drainage design is complete; identify temporary and permanent BMPs with the DHE and district environmental coordinator.', 'HDM', 'hdm-3-4'],
        ['Interim drainage', 'Interim drainage for construction phasing is a listed consideration for drainage plan sheets.', 'PDP', 'pdp-7-7-9']
      ],
      watch: [
        'A phase where a new inlet is built but its outfall pipe is not, so the low point has no drain.',
        'Silt fence drawn across a concentrated flow path.',
        'Disturbed area that leaves out staging, borrow and detour areas.'
      ],
      tools: ['swp3'],
      refs: ['hdm-3-5-tables', 'hdm-3-4', 'pdp-7-7-9', 'tceq-cgp'],
      see: ['permits', 'plans']
    },

    /* ----------------------------------------------------------- DELIVERABLES */
    {
      id: 'ord', phase: 'deliver', title: 'OpenRoads Designer: Drainage and Utilities',
      blurb: 'TxDOT\'s ORD workflow for storm drains, from seed file to sheets.',
      plain: 'TxDOT designs in OpenRoads Designer (ORD). Its Drainage and Utilities (DU) tools place inlets, pipes, ditches and catchments as 3D objects on the roadway model and compute them with a built-in StormCAD engine. (This toolset was called Subsurface Utility Design and Analysis, SUDA, in earlier versions.) TxDOT publishes a workflow manual; follow it and the TxDOT workspace.',
      steps: [
        ['Set up the file', 'Create the drainage design file in the project\'s Drainage folder from the TxDOT design seed, named for what it is (for example SH46_Prop_Drainage).'],
        ['Set the coordinate system, then attach references', 'Survey, terrain, geometry, corridor, bridge. Make the proposed terrain active.'],
        ['Place the outfall first', 'Then nodes (inlets, manholes, headwalls) using TxDOT feature definitions so they snap to the curb flow line or corridor.'],
        ['Create catchments', 'Automatic delineation from the proposed terrain or traced by hand. Assign each to its inlet. Enter C and tc.'],
        ['Set minimum tc', 'Default minimum time of concentration of 10 minutes in the calculation options.'],
        ['Place gutters and conduits', 'Draw each pipe from the upstream node to the downstream node. Use the lateral and transition tools to tie to existing pipe.'],
        ['Set the storm', 'Rainfall and return period under storm events and the rainfall-runoff alternative for the county.'],
        ['Compute the base analysis scenario', 'Solver GVF-Rational (StormCAD) with backwater analysis. Use Analysis to check your design; use Design to let the software size pipes and set inverts.'],
        ['Save design results to a new physical alternative', 'Name scenarios and alternatives clearly so the trail is easy to follow.'],
        ['Review with FlexTables and profiles', 'Catchment, node and conduit tables; profile runs to the outfall with the HGL.'],
        ['Check design constraints', 'Spread, slope, cover, drops at structures.'],
        ['Run clash detection', 'Against existing and proposed utilities and structures.'],
        ['Cut sheets', 'Drainage container file, named boundaries for plan and profile, hydraulic data tables exported from FlexTables.'],
        ['Check culverts in HY-8', 'Do not rely on ORD for culvert hydraulics.']
      ],
      criteria: [
        ['Seed and naming', 'Create from the TxDOT design seed (TxDOT_DesignSeed2d.dgn); name files by content, and manage them in ProjectWise.', 'TxDOT', 'ord-du'],
        ['Solver', 'GVF-Rational (StormCAD), flow profile method Backwater Analysis.', 'TxDOT', 'ord-du'],
        ['Rational settings', '"Use Rational Method Frequency Factors" False; "Allow Runoff Coefficient to Exceed 1.0" False.', 'TxDOT', 'ord-du'],
        ['Minimum tc', '10 minutes as the default minimum time of concentration.', 'TxDOT', 'ord-du'],
        ['Sheets', 'Plan and profile named boundaries at 1 in. = 100 ft in the workflow example; one sheet per file for large projects.', 'TxDOT', 'ord-du'],
        ['Tables', 'Export FlexTables to CSV and place them as linked tables; TxDOT prefers Axiom for embedding tables.', 'TxDOT', 'ord-du'],
        ['Known issues (DU 10.12, April 2025)', 'HGL does not project to the alignment; drainage areas do not update automatically when inlets change; the culvert calculator differs from HY-8.', 'TxDOT', 'hh-update'],
        ['Unsteady and pond tools', 'TxDOT has been reviewing CivilStorm (unsteady), PondPak (detention) and SewerGEMS (pump stations).', 'TxDOT', 'hh-update'],
        ['Training', 'TxDOT course DES752, OpenRoads Designer for Drainage Utility.', 'TxDOT', 'ord-training']
      ],
      watch: [
        'Nodes placed on the existing terrain instead of the proposed.',
        'Catchments that did not update after an inlet moved. Re-check areas before every submittal.',
        'Results reported from the wrong scenario.',
        'Trusting the "Design" run without reading what it changed.'
      ],
      tools: ['xs', 'inlet', 'pm'],
      refs: ['ord-du', 'ord-page', 'ord-training', 'hh-update'],
      see: ['storm-drain', 'inlets', 'plans', 'culverts']
    },
    {
      id: 'plans', phase: 'deliver', title: 'Drainage plan sheets',
      blurb: 'What goes in the PS&E drainage set.',
      plain: 'The plan sheets are how the design gets built and how the next engineer finds out what you assumed. TxDOT expects the hydrology and hydraulics to be shown on the plans, not only in the report.',
      steps: [
        ['Drainage area maps', 'Boundaries, area labels, flow paths, outfalls, existing and proposed where they differ.'],
        ['Hydraulic computation sheets', 'Runoff, inlet, storm drain and ditch computations with all allowables shown.'],
        ['Culvert layouts', 'Plan and cross section view of each culvert with flow line elevations, skew, end treatments and hydraulic data.'],
        ['Storm drain plan and profile', 'Pipes, structures, utilities crossed, and the hydraulic grade line.'],
        ['Special ditch plan and profile', 'Can go on the roadway plan and profile sheets.'],
        ['Hydraulic data sheets', 'One for each bridge and bridge-class culvert: drainage area, cross sections used, flows, water surfaces, velocities.'],
        ['Details', 'Junction boxes, special headwalls and wingwalls, inlet modifications, outfalls, bedding, collars, pipe connections, detention facilities.'],
        ['SWP3 sheets', 'Layouts and summary sheet.'],
        ['Notes for floodplain work', 'Required notes and data where the project crosses a FEMA flood zone.'],
        ['Quantities and estimate', 'Pipe, inlets, manholes, headwalls, riprap, trench protection, by bid item.'],
        ['Check against the district checklist', 'PS&E Preparation Manual and the PS&E QC milestone checklist list the required elements.']
      ],
      criteria: [
        ['Typical culvert and storm drain sheets', 'Drainage area maps, hydraulic calculations, culvert layouts, special ditch plan and profile, storm drain plan and profile, junction box details, detention details, miscellaneous details.', 'PDP', 'pdp-7-7-9'],
        ['Hydraulic data sheets', 'Each bridge and bridge-class culvert must have its own hydraulic data sheet showing drainage areas, the floodplain cross sections used, runoff calculations and other H&H documentation.', 'PDP', 'pdp-7-7-9'],
        ['Considerations', 'Trench excavation and protection, utility conflicts, interim drainage for construction phasing, coordination with local agencies when connecting to their systems.', 'PDP', 'pdp-7-7-9'],
        ['What must appear on plans', 'Tables 3-1 to 3-10 list, item by item, what goes on construction plans, in the permanent file and in the report.', 'HDM', 'hdm-3-5-tables'],
        ['Storm drain sheets', 'Schematic or layout, computations with allowables, plan-profile with hydraulic grade line, flow direction arrows.', 'HDM', 'hdm-3-5-tables'],
        ['Culvert data on plans', 'Design criteria, headwater and velocities for design and check floods, backwater distance, overtopping flood magnitude and frequency.', 'HDM', 'hdm-3-5-tables'],
        ['Rainfall exceptions', 'If anything other than Atlas 14 was used, note it on the plans or in the report.', 'HDM', 'hdm-4-12']
      ],
      watch: [
        'Computation sheets that do not match the model that was finally used.',
        'A drainage area map with no flow arrows or tc paths.',
        'Hydraulic data sheet missing the 100-year or the overtopping flood.',
        'Utilities shown on the plan view but not on the storm drain profile.'
      ],
      tools: ['est', 'cost', 'pm', 'swp3'],
      refs: ['pdp-7-7-9', 'hdm-3-5-tables', 'hdm-3-5', 'bcc-hds'],
      see: ['report', 'ord', 'qaqc', 'swp3']
    },
    {
      id: 'report', phase: 'deliver', title: 'The drainage report',
      blurb: 'What to write, in what order, and what to attach.',
      plain: 'The drainage report tells a reviewer, and whoever inherits the project in twenty years, what you were asked to do, what data you used, what you assumed, what you found and what you decided. It is signed and sealed. Write it so someone who has never seen the site can follow it.',
      steps: [
        ['Summary and project description', 'Location, limits, scope of drainage work, a one-paragraph conclusion.'],
        ['Criteria', 'Design storms by facility, check flood, allowables, rainfall source, methods and software with versions.'],
        ['Data', 'Survey and datum, mapping, soils, land use, earlier studies, FEMA data, gage data, site visit notes and photos.'],
        ['Existing conditions', 'Drainage patterns, existing structures and how they have performed, known flooding.'],
        ['Hydrology', 'Drainage area maps, parameters, method and why, calculations, flows for design and check floods, comparison between methods.'],
        ['Hydraulics by facility', 'Storm drains, ditches, culverts, bridges, detention, pump stations: criteria, computations, results for design and check floods, existing against proposed.'],
        ['Impacts and mitigation', 'Change in water surface and flow at each outfall and crossing, and what was done about it.'],
        ['Floodplain and permits', 'Flood zones, model sequence, rise or no rise, FPA coordination, permit triggers.'],
        ['Scour', 'Bridge scour evaluation, or a reference to the separate scour report.'],
        ['Assumptions, limitations and decisions', 'Every judgment call and exception, with the approval if one was needed.'],
        ['Appendices', 'Maps, calculations, model output, correspondence.'],
        ['Electronic files', 'Model files with a readme listing plans, scenarios and versions.'],
        ['Sign, seal, submit', 'District review, then DES H&H review and approval before the final (90%) milestone. Keep it in the district project File of Record.']
      ],
      criteria: [
        ['Review path', 'Submit the final drainage report and calculation sheets to the district, then to DES H&H, for review and approval before the final (90%) milestone.', 'PDP', 'pdp-7-7'],
        ['Seal', 'Signed and sealed by the drainage engineer of record.', 'PDP', 'pdp-7-7'],
        ['Record', 'Report and H&H calculations are kept in the district project File of Record.', 'PDP', 'pdp-7-7'],
        ['Scour', 'Include the bridge scour evaluation in the final drainage report.', 'PDP', 'pdp-7-7'],
        ['Five key elements', 'Parameters and criteria; past performance of existing facilities; judgments, assumptions and decisions; plan, profile and detail drawings; special provisions, specifications or general notes.', 'HDM', 'hdm-3-5-key'],
        ['Item-by-item contents', 'Tables 3-1 to 3-10 show what belongs in the report for data, hydrology, channels, culverts, bridges, pump stations, storm drains and SWP3.', 'HDM', 'hdm-3-5-tables'],
        ['Method choice', 'Document the reasons for selecting the hydrologic method.', 'HDM', 'hdm-4-7'],
        ['FEMA model not used', 'Explain in the H&H report and note on the plan sheet.', 'HDM', 'hdm-5-5'],
        ['Format', 'TxDOT publishes "Guidelines for Hydraulic Reports Format". Ask the district for its current template.', 'TxDOT', 'hyd-report']
      ],
      watch: [
        'A report that lists results but never says what was decided.',
        'Tables in the report that disagree with the plan sheets.',
        'No statement of datum, rainfall source or software version.',
        'Model files submitted without saying which plan is "proposed".'
      ],
      tools: ['pm'],
      refs: ['pdp-7-7', 'hdm-3-5', 'hdm-3-5-key', 'hdm-3-5-tables', 'hdm-3-5-sfha', 'hyd-report'],
      see: ['plans', 'qaqc', 'fema']
    },
    {
      id: 'qaqc', phase: 'deliver', title: 'QA/QC and review comments',
      blurb: 'The checks that catch most mistakes before TxDOT does.',
      plain: 'A second engineer checking the work is expected, and TxDOT reviewers use checklists you can use first. Most review comments are about a short list of things: criteria not stated, existing and proposed not comparable, numbers that differ between report, model and sheets, and missing check flood results.',
      steps: [
        ['Check inputs against sources', 'Areas against the map, C and CN against land use and soils, rainfall against Atlas 14, inverts against survey.'],
        ['Check units and datum', 'Acres or square miles, minutes or hours, feet NAVD 88.'],
        ['Check the criteria were applied', 'Right design storm for each road class; ponding, headwater and velocity limits shown beside results.'],
        ['Check the check flood', '100-year results and overflow paths for every facility.'],
        ['Check existing against proposed', 'Same flows, boundaries and methods; differences explained.'],
        ['Cross-check with an independent method', 'A hand calculation or one of the quick tools against the model.'],
        ['Read the model warnings', 'HEC-RAS, HEC-HMS, SWMM and ORD all report them. Clear them or explain them.'],
        ['Match report, model and sheets', 'Pick ten numbers and trace each through all three.'],
        ['Run the TxDOT checklists', 'PS&E QC milestone checklist and, for bridges, the H&H PBLR checklist.'],
        ['Log comments and responses', 'Keep a comment-response table through each milestone.'],
        ['Constructability and maintenance look', 'Cover, trench depth, utility clearance, access to clean, safety of end treatments.']
      ],
      criteria: [
        ['District and division review', 'The district reviews final hydraulic calculations and reports, then submits to DES-HYD for approval before PS&E submittal.', 'HDM', 'hdm-3-4'],
        ['H&H PBLR checklist', 'TxDOT has an H&H checklist for the Preliminary Bridge Layout Review with instructions, prioritized checks and standard comments.', 'TxDOT', 'hh-update'],
        ['PS&E checklist', 'The PS&E Preparation Manual and PS&E QC Milestone Checklist list the required drainage sheet elements.', 'PDP', 'pdp-7-7-9'],
        ['Variances', 'Any variance from a standard must be justified in writing.', 'HDM', 'hdm-2-4'],
        ['Compare methods', 'Compare results from several methods and with the historical performance of the site.', 'HDM', 'hdm-4-7'],
        ['Independent check', 'A check by a qualified engineer who did not do the work, recorded with initials and date, is standard practice and usually a contract requirement.', 'Practice', null]
      ],
      watch: [
        'Checking the arithmetic and not the assumptions.',
        'QC done on the 60% model while the 90% plans show a different one.',
        'Closing a review comment with "will comply" and no change.'
      ],
      tools: ['tc', 'inlet', 'culvert', 'ditch', 'pm'],
      refs: ['hdm-3-4', 'hh-update', 'pdp-7-7-9', 'hdm-2-4'],
      see: ['review-comments', 'report', 'plans', 'overview']
    },
    {
      id: 'review-comments', phase: 'deliver', title: 'Review comments and how to fix them',
      blurb: 'The comments reviewers write most, by deliverable, with the fix for each.',
      plain: 'Most review comments are the same few dozen, written again on every project. This page lists them by deliverable with what actually fixes each one. Read the list for a deliverable before you submit it and you will answer most comments before they are written. The comments are collected from practice, not quoted from TxDOT; the rule behind each one is on the linked topic.',
      steps: [
        ['Read the whole comment set before changing anything', 'Several comments often share one cause. Fix the cause once.'],
        ['Sort comments by cause, not by sheet', 'Criteria, inputs, model, or presentation. Inputs and criteria come first because they change everything after them.'],
        ['Call the reviewer about anything unclear', 'A five-minute call beats a wrong guess and a second review cycle.'],
        ['Fix the model first', 'Then regenerate the tables, the report and the sheets from it. Never edit a number on a sheet by hand.'],
        ['Write a response to every comment', 'Say what changed and where to see it: sheet number, report page, model plan name.'],
        ['Where you disagree, show why', 'Cite the manual section or the calculation. Do not answer with "noted".'],
        ['Check the same mistake elsewhere', 'If one culvert had no tailwater, check them all before the reviewer does.'],
        ['Have the checker verify the responses', 'The independent checker confirms each change was made, not just promised.'],
        ['Send the comment-response table with the resubmittal', 'Keep it through every milestone so closed comments stay closed.']
      ],
      criteria: [
        ['Who reviews', 'The district reviews final hydraulic calculations and reports, then submits to DES-HYD for approval before PS&E submittal.', 'HDM', 'hdm-3-4'],
        ['Standard comments exist', 'TxDOT\'s H&H checklist for the Preliminary Bridge Layout Review includes prioritized checks and standard comments.', 'TxDOT', 'hh-update'],
        ['Sheet requirements', 'The PS&E Preparation Manual and PS&E QC Milestone Checklist list the required drainage sheet elements.', 'PDP', 'pdp-7-7-9'],
        ['Variances', 'Any variance from a standard must be justified in writing.', 'HDM', 'hdm-2-4'],
        ['The comments below', 'Collected from common practice. Districts differ in emphasis, so ask for the district\'s own checklist.', 'Practice', null]
      ],
      watch: [
        'Answering "will comply" without changing anything.',
        'Fixing the sheet and leaving the model and report as they were.',
        'Treating a repeated comment as new. It means the first response did not land.'
      ],
      tools: ['pm'],
      refs: ['hdm-3-4', 'hh-update', 'pdp-7-7-9', 'hdm-2-4'],
      see: ['qaqc', 'report', 'plans']
    },
    {
      id: 'glossary', phase: 'deliver', title: 'Plain-language glossary',
      blurb: 'The abbreviations reviewers use, in one place.',
      plain: 'Drainage work is full of abbreviations. These are the ones that show up in TxDOT manuals, review comments and meetings.',
      glossary: [
        ['AEP', 'Annual exceedance probability. The chance a flood is equaled or exceeded in any year. 1% AEP is the "100-year" flood; 2% is the 50-year; 10% is the 10-year.'],
        ['BFE', 'Base flood elevation. FEMA\'s 100-year water surface.'],
        ['CGP', 'Construction General Permit, TXR150000, from TCEQ.'],
        ['CLOMR / LOMR', 'Conditional Letter of Map Revision (before construction) and Letter of Map Revision (after). FEMA\'s way of changing a flood map.'],
        ['CN', 'NRCS curve number. Higher means more runoff.'],
        ['DES-HYD', 'TxDOT Design Division, Hydraulics Branch.'],
        ['DHE', 'District Hydraulics Engineer.'],
        ['DU / SUDA', 'ORD Drainage and Utilities tools; formerly Subsurface Utility Design and Analysis.'],
        ['FIS / FIRM', 'FEMA Flood Insurance Study (the report) and Flood Insurance Rate Map (the map).'],
        ['FPA', 'Floodplain Administrator for the city or county.'],
        ['HDM', 'TxDOT Hydraulic Design Manual.'],
        ['HDS-5', 'FHWA Hydraulic Design Series 5, Hydraulic Design of Highway Culverts. The method behind HY-8.'],
        ['HEC-15 / HEC-18 / HEC-22', 'FHWA circulars on channel linings, bridge scour, and urban drainage (inlets and storm drains).'],
        ['HEC-HMS / HEC-RAS', 'U.S. Army Corps of Engineers programs for watershed hydrology and river hydraulics.'],
        ['HGL', 'Hydraulic grade line. The level water would rise to in a manhole or inlet.'],
        ['Headwater / tailwater', 'Water depth upstream of a culvert, and downstream of it.'],
        ['HY-8', 'FHWA\'s culvert analysis program.'],
        ['NFIP', 'National Flood Insurance Program.'],
        ['NWP 14', 'USACE Nationwide Permit 14, Linear Transportation Projects.'],
        ['ORD', 'OpenRoads Designer, TxDOT\'s roadway design software.'],
        ['PBLR', 'Preliminary Bridge Layout Review.'],
        ['PDP Manual', 'TxDOT Project Development Process Manual.'],
        ['PS&E', 'Plans, specifications and estimate.'],
        ['ROW', 'Right-of-way.'],
        ['SET', 'Safety end treatment on a culvert or driveway pipe.'],
        ['SFHA', 'Special Flood Hazard Area. FEMA\'s mapped 100-year floodplain (Zones A, AE, AH, AO, V, VE).'],
        ['SWP3 / SW3P', 'Storm Water Pollution Prevention Plan.'],
        ['tc', 'Time of concentration.'],
        ['TPDES', 'Texas Pollutant Discharge Elimination System.']
      ],
      refs: ['hdm-org', 'hdm-4-6', 'fhwa-sw'],
      see: ['overview']
    }
  ];

  var GUIDE = {
    reviewed: 'December 2026',
    refs: REFS, tools: TOOLS, phases: PHASES, topics: TOPICS
  };
  root.DRAINAGE_GUIDE = GUIDE;
  if (typeof module !== 'undefined' && module.exports) module.exports = GUIDE;
})(typeof window !== 'undefined' ? window : globalThis);
