/* FERC Large Load Show Cause Orders — single source of truth.
 * Loaded as a plain script (no fetch / no build step) so it works on GitHub Pages
 * project paths and from file:// without CORS. Rendered by app.js.
 *
 * Provenance tiers per record/source:
 *   'ferc'     — quoted/paraphrased FERC issuance text (press release, fact sheet, summaries, RM26-4)
 *   'doe'      — the DOE §403 letter / ANOPR (primary PDF, OCR-extracted)
 *   'analysis' — our synthesis from cited primary + secondary sources (visibly distinguished in UI)
 */
window.FERC_DATA = (function () {
  const SOURCES = {
    doe403: {
      label: "DOE §403 Letter & enclosed ANOPR",
      org: "U.S. Dept. of Energy (Sec. Chris Wright)",
      tier: "doe",
      url: "https://www.energy.gov/sites/default/files/2025-10/403%20Large%20Loads%20Letter.pdf",
      captured: "2026-06-22",
      published: "2025-10-23",
      note: "16-pp. primary PDF, downloaded from energy.gov and text-extracted.",
    },
    fercPR: {
      label: "News Release: “FERC Launches Aggressive Targeted Action to Speed Large Load Integration”",
      org: "FERC, Office of External Affairs",
      tier: "ferc",
      url: "https://www.ferc.gov/news-events/news/ferc-launches-aggressive-targeted-action-speed-large-load-integration",
      archiveUrl: "http://web.archive.org/web/20260618211730/https://www.ferc.gov/news-events/news/ferc-launches-aggressive-targeted-action-speed-large-load-integration",
      captured: "2026-06-18 (Internet Archive)",
      published: "2026-06-18",
      note: "Live page is Cloudflare-gated; chip opens the fixed June 18, 2026 Wayback snapshot the text was checked against.",
    },
    fercFS: {
      label: "Fact Sheet: “FERC Takes Action to Supercharge America’s Grid…”",
      org: "FERC",
      tier: "ferc",
      url: "https://www.ferc.gov/news-events/news/fact-sheet-ferc-takes-action-supercharge-americas-grid-efficiency-reliability-and",
      archiveUrl: "http://web.archive.org/web/20260620020229/https://www.ferc.gov/news-events/news/fact-sheet-ferc-takes-action-supercharge-americas-grid-efficiency-reliability-and",
      captured: "2026-06-20 (Internet Archive)",
      published: "2026-06-18",
      note: "Enumerates the five categories, the 30/60-day deadlines, the jurisdictional boundary and the regional distinctions verbatim. Chip opens the fixed snapshot.",
    },
    fercSum: {
      label: "Summaries: June 2026 Commission Meeting",
      org: "FERC, Office of External Affairs",
      tier: "ferc",
      url: "https://www.ferc.gov/news-events/news/summaries-june-2026-commission-meeting",
      archiveUrl: "http://web.archive.org/web/20260618204955/https://www.ferc.gov/news-events/news/summaries-june-2026-commission-meeting",
      captured: "2026-06-18 (Internet Archive)",
      note: "Confirms the item→RTO→docket mapping and the related E-2 / E-6 agenda items. Chip opens the fixed snapshot.",
    },
    fercRM264: {
      label: "Docket RM26-4-000 landing page: “Interconnection of Large Loads…”",
      org: "FERC",
      tier: "ferc",
      url: "https://www.ferc.gov/rm26-4",
      archiveUrl: "http://web.archive.org/web/20260619085932/https://www.ferc.gov/rm26-4",
      captured: "2026-06-19 (Internet Archive)",
      published: "2026-01-13",
      note: "DOE Oct. 23, 2025 §403 directive; >20 MW definition; four summarized ANOPR questions; comment period extended (page last updated Jan 13, 2026). Chip opens the fixed snapshot.",
    },
    // The six order PDFs — downloaded via browser (past Cloudflare) and OCR'd; page-1 captions verified.
    e7: { label: "Order E-7 (PJM): EL26-67-000 · 195 FERC ¶ 61,211", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e-7-el26-67-000", captured: "2026-06-22", note: "Downloaded & OCR'd, 114 pp; §206 order, issued June 18, 2026; caption verified." },
    e8: { label: "Order E-8 (MISO): EL26-70-000 · 195 FERC ¶ 61,212", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e-8-el26-70-000", captured: "2026-06-22", note: "Downloaded & OCR'd, 115 pp; §206 order, issued June 18, 2026; caption verified." },
    e9: { label: "Order E-9 (SPP): EL26-68-000 · 195 FERC ¶ 61,213", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e-9-el26-68-000", captured: "2026-06-22", note: "Downloaded & OCR'd, 92 pp; §206 order, issued June 18, 2026; caption verified." },
    e10: { label: "Order E-10 (CAISO): EL26-71-000 · 195 FERC ¶ 61,214", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e-10-el26-71-000", captured: "2026-06-22", note: "Downloaded & OCR'd, 118 pp; §206 order, issued June 18, 2026; caption verified." },
    e11: { label: "Order E-11 (ISO-NE): EL26-72-000 · 195 FERC ¶ 61,215", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e11-el26-72-000", captured: "2026-06-22", note: "Downloaded & OCR'd, 115 pp; §206 order, issued June 18, 2026; caption verified." },
    e12: { label: "Order E-12 (NYISO): EL26-69-000 · 195 FERC ¶ 61,216", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e12-el26-69-000", captured: "2026-06-22", note: "Downloaded & OCR'd, 119 pp; §206 order, issued June 18, 2026; caption verified." },
    e2: { label: "Order E-2 (PJM co-location): EL25-49-002 · 195 FERC ¶ 61,209", org: "FERC", tier: "order", url: "https://www.ferc.gov/media/e-2-el25-49-002", captured: "2026-06-30",
      published: "2026-06-18", note: "Downloaded & OCR'd, 278 pp; Order on Rehearing, Clarification, Compliance Filing, and Paper Hearing on PJM’s December 18, 2025 co-location order (193 FERC ¶ 61,217), issued June 18, 2026 at the same meeting as E-7 to E-12; caption verified. Finalizes the rates and terms for the three new transmission services the six show cause orders extend to the other regions." },
    akin: { label: "“FERC Issues Landmark Show Cause Orders on Large Load Interconnection”", org: "Akin Gump (Speaking Energy)", tier: "secondary", url: "https://www.akingump.com/en/insights/blogs/speaking-energy/ferc-issues-landmark-show-cause-orders-on-large-load-interconnection", captured: "2026-06-22", note: "Law-firm client alert." },
    sheppard: { label: "“FERC Orders Six RTOs to Address Specific Reforms… Speed to Power”", org: "Sheppard Mullin", tier: "secondary", url: "https://www.sheppard.com/insights/blogs/ferc-orders-six-rtos-to-address-specific-reforms-to-effectuate-speed-to-power-that-will-facilitate-the-integration-of-large-loads", captured: "2026-06-22", note: "Law-firm client alert." },
    whitecase: { label: "“PJM proposes to carve out new services for co-located data centers”", org: "White & Case", tier: "secondary", url: "https://www.whitecase.com/insight-alert/pjm-proposes-carve-out-new-services-co-located-data-centers", captured: "2026-06-22", note: "Co-location context (PJM EL25-49 line)." },
    pjmcoloc: { label: "“FERC Issues Order Clarifying Data Center and Large Load Interconnection Procedures in PJM”", org: "National Law Review", tier: "secondary", url: "https://natlawreview.com/article/ferc-issues-order-clarifying-data-center-and-large-load-interconnection-procedures", captured: "2026-06-27", note: "FERC’s Dec. 18, 2025 PJM co-location order (EL25-49-000, 193 FERC ¶ 61,217): found PJM’s tariff unjust and unreasonable; set co-located-load procedures, interim non-firm and contract-demand transmission service, and behind-the-meter netting limits for large loads. The ‘December PJM ruling’ the June orders build on." },
    natlaw: { label: "“FERC Acts on Large Load Integration: Key Issues Addressed”", org: "National Law Review", tier: "secondary", url: "https://natlawreview.com/article/ferc-acts-large-load-integration-key-issues-addressed", captured: "2026-06-22", note: "Source of the derived procedural calendar dates." },
    aaf: { label: "“FERC Data Center Orders Accelerate Grid Connection”", org: "American Action Forum", tier: "secondary", url: "https://www.americanactionforum.org/insight/ferc-data-center-orders-accelerate-grid-connection/", captured: "2026-06-22", note: "Policy analysis; §206-vs-NOPR timeline framing." },
    utilitydive: { label: "Utility Dive: large-load / co-location coverage", org: "Utility Dive", tier: "secondary", url: "https://www.utilitydive.com/news/ferc-doe-data-center-interconnection/823360/", captured: "2026-06-22", note: "Trade press; cost-recovery-agreement and generator-reaction reporting." },
    rtoinsider: { label: "“FERC Directs RTOs to Fix Large Load Interconnections as Answer to DOE ANOPR”", org: "RTO Insider", tier: "secondary", url: "https://www.rtoinsider.com/134751-ferc-issues-show-cause-orders-iso-rtos-large-load/", captured: "2026-06-22", note: "Trade press." },
    latitude: { label: "“FERC to grid operators: Connect large loads to transmission faster”", org: "Latitude Media", tier: "secondary", url: "https://www.latitudemedia.com/news/ferc-to-grid-operators-connect-large-loads-to-transmission-faster/", captured: "2026-06-22", note: "Trade press." },
    tdworld: { label: "“FERC Orders ‘Aggressive Targeted Action’ to Speed Power…”", org: "T&D World", tier: "secondary", url: "https://www.tdworld.com/transmission-reliability/article/55385369/ferc-orders-aggressive-targeted-action-to-speed-power-to-support-data-centers", captured: "2026-06-22", note: "Trade press." },
    powermag: { label: "“FERC Orders All Six Regional Grid Operators to Justify or Rewrite Large-Load Tariffs”", org: "POWER Magazine", tier: "secondary", url: "https://www.powermag.com/ferc-orders-all-six-regional-grid-operators-to-justify-or-rewrite-large-load-tariffs/", captured: "2026-06-22", note: "Trade press; 200M Americans / 31+ states framing." },
    rew: { label: "“FERC takes historic action… ‘defend or revise’ large load interconnection tariffs”", org: "Renewable Energy World", tier: "secondary", url: "https://www.renewableenergyworld.com/energy-business/policy-and-regulation/ferc-takes-historic-action-orders-us-grid-operators-to-defend-or-revise-large-load-interconnection-tariffs/", captured: "2026-06-22", note: "Trade press." },
    substack: { label: "“FERC Kicks off a Transparency Wave on Large Load Interconnection”", org: "Arushi Sharma Frank (Substack)", tier: "secondary", url: "https://arushisharmafrank.substack.com/p/ferc-kicks-off-a-transparency-wave", captured: "2026-06-22", note: "Independent policy commentary; abeyance/pause mechanics, no-show/stranded-cost framing, coverage-gap observations." },
    // Named-voice commentary (added 2026-06-23) backing the spectrum section in Tab 3 only.
    norris: { label: "POWER Magazine on the Duke “Rethinking Load Growth” flexible-loads study", org: "POWER Magazine", tier: "secondary", url: "https://www.powermag.com/duke-researchers-grid-flexibility-key-to-accommodate-load-growth/", captured: "2026-06-23", note: "Reports the Tyler Norris et al. (Duke Nicholas Institute) finding that curtailing a small share of a large load’s annual peak frees existing grid capacity; basis for the flexible-load reform." },
    kavulla: { label: "Texas Energy & Power on Travis Kavulla’s “open season” argument", org: "Texas Energy & Power", tier: "secondary", url: "https://www.texasenergyandpower.com/p/price-the-grid-or-keep-rationing", captured: "2026-06-23", note: "Discusses Kavulla’s American Affairs essay arguing for pricing grid access via a gas-pipeline-style ‘open season’ with transferable rights." },
    kavullali: { label: "Travis Kavulla on data-center power pricing", org: "Travis Kavulla on LinkedIn", tier: "secondary", url: "https://www.linkedin.com/posts/travis-kavulla-a199994_how-will-data-centers-pay-for-power-american-activity-7462986821577400321-Lakz", captured: "2026-06-29", note: "LinkedIn post around Kavulla's American Affairs argument; the comment thread sharpened the point that large-load competition between regulated monopolies can erode consumer surplus if hyperscalers do not internalize incremental infrastructure costs." },
    insideclimate: { label: "“Federal Regulators Tell Grid Operators to Fix Their Rules on Data Centers”", org: "Inside Climate News", tier: "secondary", url: "https://insideclimatenews.org/news/18062026/federal-energy-regulatory-commission-data-center-orders/", captured: "2026-06-23", note: "June 18, 2026 coverage carrying Sierra Club and Southern Environmental Law Center reactions." },
    publiccitizen: { label: "“FERC Must Reconsider Risks Posed by Data Centers to Power Grids”", org: "Public Citizen", tier: "secondary", url: "https://www.citizen.org/news/ferc-must-reconsider-risks-posed-by-data-centers-to-power-grids/", captured: "2026-06-23", note: "Consumer-watchdog stance; pressed for a temporary moratorium on new data-center interconnections pending NERC reliability alerts." },
    // Post-issuance commentary refresh (gathered 2026-06-24).
    heatmap: { label: "“FERC Has a New Plan for Data Centers”", org: "Heatmap News (Matthew Zeitlin)", tier: "secondary", url: "https://heatmap.news/energy/ferc-data-center-plan", captured: "2026-06-24", note: "Analysis; carries former FERC chairman Neil Chatterjee’s ‘a very FERC-y approach’ reaction and PJM price-surge context." },
    duanemorris: { label: "“FERC Acts to Advance Data Center and Large Load Integration in Six RTO Regions”", org: "Duane Morris LLP", tier: "secondary", url: "https://www.duanemorris.com/alerts/ferc_acts_advance_data_center_large_load_integration_six_rto_regions_0626.html", captured: "2026-06-24", note: "Law-firm alert; partner Robert Montejo on flexibility as connection leverage." },
    mdopc: { label: "“Maryland lawmakers back data center transmission cost complaint at FERC”", org: "Utility Dive", tier: "secondary", url: "https://www.utilitydive.com/news/maryland-ratepayer-advocate-ferc-data-center-complaint-transmission/823244/", captured: "2026-06-24", note: "Maryland Office of People’s Counsel complaint on PJM cost allocation; 80 state lawmakers in support; ~$1.6B ratepayer exposure cited." },
    // Coverage refresh (gathered 2026-06-27): the story moved past trade/law press into analyst, mainstream and sector outlets.
    bloomberglaw: { label: "“Energy Regulator Staves Off Critique in New Data Center Orders”", org: "Bloomberg Law", tier: "secondary", url: "https://news.bloomberglaw.com/environment-and-energy/energy-regulator-staves-off-critique-in-new-data-center-orders", captured: "2026-06-27", note: "Analyst read that the per-RTO §206 record is built to resist litigation; quotes Jennifer Danis (Institute for Policy Integrity), Larry Gasteiger (WIRES) and Matthew Christiansen (Wilson Sonsini)." },
    thehill: { label: "“FERC lays out AI data center, grid operator reforms”", org: "The Hill", tier: "secondary", url: "https://thehill.com/policy/energy-environment/5931287-ai-data-centers-grid-operators-ferc/", captured: "2026-06-27", note: "Mainstream political-press coverage; carries the federal-transmission vs. state-retail cost-shifting split." },
    dcknowledge: { label: "“FERC Targets Grid Rules for Data Centers and Large Loads”", org: "Data Center Knowledge", tier: "secondary", url: "https://www.datacenterknowledge.com/build-design/ferc-targets-grid-rules-for-data-centers-and-large-loads", captured: "2026-06-27", note: "The affected industry’s own trade press; developer-side read on speed-to-power." },
    enr: { label: "“FERC Orders Grid Operators to Rework Data Center Power Rules”", org: "Engineering News-Record", tier: "secondary", url: "https://www.enr.com/articles/63195-ferc-orders-grid-operators-to-rework-data-center-power-rules", captured: "2026-06-27", note: "Engineering and construction trade coverage." },
    ieee: { label: "“U.S. Pushes Grid Operators to Connect Data Centers Faster”", org: "IEEE Spectrum", tier: "secondary", url: "https://spectrum.ieee.org/ferc-data-center-policy", captured: "2026-06-27", note: "Engineering and technical-audience coverage of the June 18 orders; speed-to-connect paired with consumer cost protections." },
    peskoe: { label: "“An outdated FERC policy is undermining the White House’s ratepayer protection pledge”", org: "Utility Dive", tier: "secondary", url: "https://www.utilitydive.com/news/ferc-transmission-policy-white-house-ratepayer-protection-peskoe/815438/", captured: "2026-06-28", note: "Op-ed by Ari Peskoe (Harvard Electricity Law Initiative), published 2026-04-15: argues FERC’s 1994 transmission-pricing policy lets utilities socialize data-center upgrade costs, and that FERC should require full cost assignment plus disaggregated-pricing transparency." },
    latitudedocket: { label: "“What’s in FERC’s large load interconnection docket”", org: "Latitude Media", tier: "secondary", url: "https://www.latitudemedia.com/news/whats-in-fercs-large-load-interconnection-docket/", captured: "2026-06-28", note: "Docket-comment analysis (2025-11-25): AI/tech filers agree the current process hampers growth but split on federal preemption; OpenAI proposes a >250 MW ‘national interest’ fast lane, while Google, Meta, Amazon and the Data Center Coalition favor preserving the state role." },
    doeApplaud: { label: "“The Department of Energy Applauds FERC’s Action on Large Load Interconnection Reform”", org: "U.S. Department of Energy", tier: "doe", url: "https://www.energy.gov/articles/department-energy-applauds-fercs-action-large-load-interconnection-reform", captured: "2026-06-28", note: "Official DOE statement, June 18, 2026: the agency that directed FERC (via the §403 ANOPR) endorses the show cause orders as speed-to-power with ratepayer protection; carries a Secretary Wright quote." },
    techcrunch: { label: "“AI data centers just got a government-mandated fast lane to the grid”", org: "TechCrunch", tier: "secondary", url: "https://techcrunch.com/2026/06/18/ai-data-centers-just-got-a-government-mandated-fast-lane-to-the-grid/", captured: "2026-06-29", note: "Tech / startup press framing: FERC gives data centers and other large loads a faster interconnection path, while the power-supply shortage remains the harder bottleneck." },
    apdata: { label: "“Federal regulators order grid operators to speed power to energy-hungry AI data centers”", org: "Associated Press", tier: "secondary", url: "https://apnews.com/article/power-electricity-ai-plants-data-centers-grid-506e3d206871111f15c3c62fc5368be5", captured: "2026-06-29", note: "Mainstream wire coverage: unanimous FERC vote, state retail-rate authority preserved, data centers assigned upgrade costs, and public backlash over power, water, noise and land-use impacts." },
    tomhardware: { label: "“US energy regulator to order grid operators to expedite AI data center applications”", org: "Tom’s Hardware", tier: "secondary", url: "https://www.tomshardware.com/tech-industry/data-centers/us-energy-regulator-to-order-grid-operators-to-expedite-ai-data-center-applications-says-projects-should-bring-their-own-power-or-cut-usage-during-high-demand", captured: "2026-06-29", note: "Hardware / tech-industry read: the fast lane is tied to bring-your-own-power or curtailment, while the article links the order to PJM rate pressure, Maryland cost-allocation backlash, and local opposition to data centers." },
    dcdpowerup: { label: "“Republican senator introduces bill to impose federal rules on data center grid connections”", org: "Data Center Dynamics", tier: "secondary", url: "https://www.datacenterdynamics.com/en/news/republican-senator-introduces-bill-to-impose-federal-rules-on-data-center-grid-connections/", captured: "2026-06-29", note: "Federal-legislation context: Sen. Cynthia Lummis's POWER Up Act would set a 100 MW large-load threshold and direct FERC to issue standardized transmission-level interconnection rules while preserving state/local authority over siting, retail rates and generation." },
    eenewsferc: { label: "“FERC acts to force US markets to protect electricity ratepayers”", org: "E&E News by POLITICO", tier: "secondary", url: "https://www.eenews.net/articles/ferc-acts-to-force-us-markets-to-protect-electricity-ratepayers/", captured: "2026-06-29", note: "E&E / Politico coverage of the June 18 orders; Josh Siegel contributed to the story. Carries Nvidia, EEI, John Miller, Neil Chatterjee and Robert Gramlich reactions around ratepayer protection, speed-to-power and jurisdiction." },
    xschifman: { label: "“FERC Reforms Large Load Interconnection; Security Gaps Remain”", org: "Ben Schifman on X", tier: "secondary", url: "https://x.com/BenSchifman/article/2067679572431138993", captured: "2026-06-29", note: "X article surfaced in the social scan: reads FERC's large-load reform as an interconnection-speed move but flags unresolved grid-security and reliability questions." },
    xnearco: { label: "“The Sixty-Day Clock: FERC”", org: "NeArco Capital on X", tier: "secondary", url: "https://x.com/NearcoCapital/article/2069126584909303911", captured: "2026-06-29", note: "X article surfaced in the social scan: investor / infrastructure framing around the 60-day response clock and the physical scarcity of power for data centers." },
    xhalcyon: { label: "“What’s Happening in Energy June 26”", org: "Halcyon on X", tier: "secondary", url: "https://x.com/Halcyon/article/2070478226141712581", captured: "2026-06-29", note: "X article surfaced in the social scan: curates the FERC large-load action into a broader energy-alert stream, showing the order is now part of the recurring data-center / grid watchlist." },
    jigarferc: { label: "Jigar Shah on FERC's June 18 large-load orders", org: "Jigar Shah on LinkedIn", tier: "secondary", url: "https://www.linkedin.com/posts/jigarshahdc_on-june-18-ferc-didnt-issue-a-sweeping-activity-7475542327546122240-WudI", captured: "2026-06-29", note: "Former DOE Loan Programs Office director Jigar Shah reads the orders as a clever region-by-region move that targets the speed-to-power bottleneck, not the underlying electricity-price problem; he also flags missing public capacity / demand data." },
    benferc: { label: "Ben Inskeep on FERC large-load interconnection", org: "Ben Inskeep on X", tier: "secondary", url: "https://x.com/Ben_Inskeep/status/2068025625860841880", captured: "2026-06-29", note: "X reaction surfaced in the social scan: Citizens Action Coalition's Ben Inskeep rejects the premise that data centers need more help connecting to the grid, while saying he is encouraged to see FERC's large-load interconnection action." },
    bennerc: { label: "“NERC issues Level 3 alert, mandates action to address data center load losses”", org: "Utility Dive", tier: "secondary", url: "https://www.utilitydive.com/news/nerc-issues-rare-level-3-alert-over-data-center-load-losses/819295/", captured: "2026-06-29", note: "Reliability context for Ben Inskeep's data-center stance: warns that data-center-driven grid instability could become severe and calls for standards protecting ratepayers from stability, reliability and resiliency impacts." },
    mohanferc: { label: "Affidavit of Levitt, Mohan, Quint and Tanneeru on behalf of Eolian", org: "Eolian / Brattle / Elevate Energy Consulting", tier: "secondary", url: "https://www.brattle.com/wp-content/uploads/2025/11/2025.11.21-RM26-4-Affidavit-of-Levitt-et-al-for-Eolian-L.P.pdf", captured: "2026-06-29", note: "RM26-4 filing co-authored by Aniruddh Mohan: argues that hybrid large-load / generation facilities can be studied by modeling both generation and load, including dispatchability and load curtailment, so N-0 and N-1 flows stay within limits." },
    mohanx: { label: "Aniruddh Mohan on PJM data-center transmission cost scrutiny", org: "Aniruddh Mohan on X", tier: "secondary", url: "https://x.com/aniruddh_mohan/status/2069973894237184457", captured: "2026-06-29", note: "X post surfaced in the social scan: flags increasing scrutiny over who pays for transmission to connect data centers, including the Maryland ratepayer complaint against PJM and the claim that Maryland ratepayers face more than $2 billion in transmission costs for new data centers." },
    arthurwm: { label: "“Data centers are adding an extra 220 gigawatts of electricity demand in the US”", org: "Wood Mackenzie / Energy Gang", tier: "secondary", url: "https://www.woodmac.com/podcasts/energy-gang/data-centers-are-adding-an-extra-220-gigawatts-of-electricity-demand-in-us/", captured: "2026-06-29", note: "Developer-operations lens: Arthur Haubenstock (Equinix) discusses real data-center electricity needs, the limits of bring-your-own-power / bring-your-own-new-clean-energy ideas, backup generation constraints, local grid impacts and why grids matter." },
    jeffdennis: { label: "“FERC Directs Grid Reform to Support Large Loads and Customer Affordability”", org: "Jeff Dennis / Electricity Customer Alliance", tier: "secondary", url: "https://www.linkedin.com/posts/jeffdennis77_ecaferclargeloadinterconnectionstatementpdf-activity-7473477334738599936-NWa-", captured: "2026-06-29", note: "Electricity Customer Alliance statement from Jeff Dennis: supports FERC's direction to speed large-load interconnection while making new large loads bear the costs incurred to serve them, improving transparency, and working with states." },
    simonmahan: { label: "“Southeast Energy Opportunities Require a Bigger, Better, Faster Grid”", org: "CEBA / Southern Renewable Energy Association", tier: "secondary", url: "https://ceba.org/southeast-energy-opportunities-require-a-bigger-better-faster-grid-business-leaders-call-for-regional-transmission-planning/", captured: "2026-06-29", note: "Simon Mahan (SREA) argues that manufacturers and data centers are bringing jobs to the Southeast, but without modern regional transmission the region risks higher prices, power shortages and lost economic opportunity." },
    briggswhite: { label: "“Demand is Here — Are We Ready to Build?”", org: "Briggs White on LinkedIn", tier: "secondary", url: "https://www.linkedin.com/pulse/demand-hereare-we-ready-build-briggs-white-cixae", captured: "2026-06-29", note: "Briggs White (Keystone Ascent) frames data-center demand as a physical infrastructure and supply-chain buildout: co-location is now assumed, emergency load reduction deserves deeper analysis, and long lead times for gas turbines, transformers and interconnection force regulators to balance affordability and reliability." },
    heathermcgeory: { label: "“American Energy, American AI: Powering a Secure Future”", org: "American Clean Power", tier: "secondary", url: "https://cleanpower.org/blog/american-energy-american-ai-powering-a-secure-future/", captured: "2026-06-29", note: "CoreWeave hyperscaler voice: Heather McGeory says data-center power conversations have moved from megawatts to gigawatts, and frames energy availability as a national-security / AI-infrastructure issue." },
    aysecoskun: { label: "“Transforming Data Centers into Grid-Responsive Powerhouses”", org: "Boston University", tier: "secondary", url: "https://www.bu.edu/eng/2025/07/01/transforming-data-centers-into-grid-responsive-powerhouses/", captured: "2026-06-29", note: "Academic / Emerald AI voice: Ayse Coskun's research makes data-center energy flexibility central to grid stability and sustainability; relevant to FERC's flexible-load study category." },
    varunsivaram: { label: "“The rise of flexible data centers”", org: "Latitude Media", tier: "secondary", url: "https://www.latitudemedia.com/news/catalyst-the-rise-of-flexible-data-centers/", captured: "2026-06-29", note: "Emerald AI voice: Varun Sivaram argues AI data centers can operate as flexible grid assets rather than fixed loads; related search also surfaced his LinkedIn post on visits to the White House, FERC and DOE to showcase AI flexibility." },
    timlatimer: { label: "“Tim Latimer’s vision for Fervo and geothermal energy”", org: "Fast Company", tier: "secondary", url: "https://www.fastcompany.com/91549060/tim-latimer-fervo-energy-world-changing-ideas-2026", captured: "2026-06-29", note: "Firm-power supply voice: Tim Latimer and Fervo are tied to Google data-center clean-power procurement, including the Nevada project and larger Utah geothermal buildout." },
    jeffbladen: { label: "“Can data centers be good grid citizens?”", org: "Volts / Verrus", tier: "secondary", url: "https://www.volts.wtf/p/can-data-centers-be-good-grid-citizens", captured: "2026-06-29", note: "Flexible-data-center operator voice: Jeff Bladen explains how asset-backed flexible data centers can operate as grid assets rather than passive large loads." },
    jamienolan: { label: "Jennifer Granholm on Power Demand and Governors Races", org: "Jamie Nolan / Energy Empire", tier: "secondary", url: "https://www.linkedin.com/posts/jamiemnolan_the-episode-i-have-been-waiting-for-has-finally-activity-7475925914535538691-kMB8", captured: "2026-06-29", note: "Public-narrative voice: Jamie Nolan frames data centers as neither automatic villains nor automatic allies; the political question is whether guardrails make them lower bills rather than raise them." },
    luciatian: { label: "“The AI Energy Nexus”", org: "Google Data Centers podcast", tier: "secondary", url: "https://datacenters.google/podcast/the-ai-energy-nexus/", captured: "2026-06-29", note: "Google clean-energy voice: Lucia Tian frames AI load growth as a race to secure carbon-free power through advanced geothermal, nuclear, storage and grid-optimization partnerships." },
    saraaxelrod: { label: "“Big Tech steps up: companies agree to cover energy costs amid AI data center surge”", org: "Crusoe / LinkedIn", tier: "secondary", url: "https://www.linkedin.com/posts/this-with-krish_big-tech-steps-up-companies-agree-to-cover-activity-7435339817791672320-T8HB", captured: "2026-06-29", note: "Crusoe government-affairs voice: Sara Axelrod frames AI compute as making energy the defining constraint and competitive advantage for data infrastructure, with Crusoe taking an energy-first / BYO-power approach." },
    chaselochmiller: { label: "“US grid overhaul urgently needed to meet AI load: FERC”", org: "Argus Media", tier: "secondary", url: "https://www.argusmedia.com/en/news-and-insights/latest-market-news/2804882-us-grid-overhaul-urgently-needed-to-meet-ai-load-ferc", captured: "2026-06-29", note: "Crusoe CEO voice: Chase Lochmiller says developers are pairing data-center growth with their own behind-the-meter generation and situating facilities near stranded or underutilized supply." },
    cullycavness: { label: "“The data center event that became an energy event”", org: "Latitude Media", tier: "secondary", url: "https://www.latitudemedia.com/news/the-data-center-event-that-became-an-energy-event/", captured: "2026-06-29", note: "Crusoe operator voice: Cully Cavness describes gas as a bridge to grid power at Abilene / Stargate, showing how the data-center buildout is turning into an energy-buildout story." },
    amandapc: { label: "“How Big Tech learned to speak FERC”", org: "E&E News by POLITICO", tier: "secondary", url: "https://www.eenews.net/articles/how-big-tech-learned-to-speak-ferc/", captured: "2026-06-29", note: "Google data-center-energy voice: Amanda Peterson Corio says tech companies need solutions that better utilize the grid, and Utility Dive reports her point that paying other customers to shift load can be faster and cheaper than curtailing data-center chips." },
    charleshua: { label: "“Thousands of Hoover Dams: Utilities request $1.4 trillion in spending through 2030”", org: "Latitude Media / PowerLines", tier: "secondary", url: "https://www.latitudemedia.com/news/thousands-of-hoover-dams-utilities-request-1-4-trillion-in-spending-through-2030/", captured: "2026-06-29", note: "Affordability / utility-regulation voice: Charles Hua argues data centers are an important energy topic but rate increases also reflect the utility business model and a need for regulatory transparency and modernization." },
    chrisgillett: { label: "“Why American data centers can’t plug in”", org: "Works in Progress", tier: "secondary", url: "https://worksinprogress.co/issue/why-american-data-centers-cant-plug-in/", captured: "2026-06-29", note: "Grid-mechanics voice: Chris Gillett argues the United States has electricity to power AI buildout, but the bottleneck is connecting data centers and power plants to the grid; flexible connection rights are part of the fix." },
    shanumathew: { label: "Shanu Mathew on FERC large-load reform and energized gigawatts", org: "Shanu Mathew", tier: "secondary", url: "https://www.shanumathew.com/writing/data-centers-focus-on-energized-gw", captured: "2026-06-29", note: "Capital-markets / infrastructure voice: Mathew tracks energized GW, power constraints and political resistance as the real investment variables; his X thread reads FERC's reform as fixing slow, inconsistent data-center interconnection rules and making full upgrade-cost responsibility central." },
    joshlevi: { label: "Testimony: Josh Levi, President, Data Center Coalition", org: "FERC Reliability Technical Conference", tier: "secondary", url: "https://www.ferc.gov/media/testimoniescomments-josh-levi-president-data-center-coalition", captured: "2026-06-29", note: "Data Center Coalition voice: Levi tells FERC the industry needs faster infrastructure and broader public understanding of data centers' grid role." },
    cymcgeady: { label: "“The Electricity Supply Bottleneck on U.S. AI Dominance”", org: "CSIS / Cy McGeady", tier: "secondary", url: "https://www.csis.org/analysis/electricity-supply-bottleneck-us-ai-dominance", captured: "2026-06-29", note: "Equinix energy-policy voice with CSIS source lineage: Cy McGeady argues electricity supply is a bottleneck for U.S. AI dominance and maps where data-center investment is moving based on generation, permitting and land-use constraints." },
    cymcneill: { label: "Cy McNeill, Senior Director of Federal Affairs", org: "Data Center Coalition", tier: "secondary", url: "https://datacentercoalition.org/cpages/cy-mcneill", captured: "2026-06-29", note: "Data Center Coalition federal-affairs voice: Cy McNeill represents DCC in federal energy, transmission, siting and permitting advocacy; separate from Equinix's Cy McGeady." },
    davidyoung: { label: "Data Center Coalition committee leadership", org: "Data Center Coalition", tier: "secondary", url: "https://datacentercoalition.org/cpages/committee-leadership", captured: "2026-06-29", note: "Data-center federal-policy voice: David Young of Equinix is listed as a Data Center Coalition Federal Policy Leadership Advisory Council co-chair." },
    taggreason: { label: "QTS Co-CEO Tag Greason on data-center capacity delivery", org: "TD Securities", tier: "secondary", url: "https://www.tdsecurities.com/ca/en/tdc-insights-qts-on-data-center-outlook", captured: "2026-06-29", note: "Data-center operator / capital-delivery voice: Tag Greason discusses hyperscale AI demand and bottlenecks for delivering data-center capacity." },
    rimaalaily: { label: "Rima Alaily on We Energies data-center rate", org: "Rima Alaily on LinkedIn", tier: "secondary", url: "https://www.linkedin.com/posts/rima-alaily_we-energies-data-center-rate-activity-7432819257794699264-2ips", captured: "2026-06-29", note: "Microsoft hyperscaler voice: Alaily says Microsoft has committed to pay its own way so its data centers do not increase residents' electricity prices, pointing to Wisconsin's Very Large Customer tariff as the mechanism." },
    brianakobor: { label: "Google's Capacity Commitment Framework for large loads", org: "LinkedIn / Simple Thread", tier: "secondary", url: "https://www.linkedin.com/posts/justinetheredge_yesterday-briana-kobor-shed-light-on-the-activity-7331290739412189186-Hs8W", captured: "2026-06-29", note: "Google hyperscaler voice: Briana Kobor's ESIG presentation described Google's Capacity Commitment Framework, shifting forecasting risk and capacity-planning uncertainty from utilities to large customers through long-term commitments, minimum charges, collateral and transparent modification fees." },
    redditecon: { label: "r/Economics thread: “AI data centers just got a government-mandated fast lane…”", org: "Reddit", tier: "secondary", url: "https://www.reddit.com/r/Economics/comments/1ua07ck/ai_data_centers_just_got_a_governmentmandated/", captured: "2026-06-29", note: "Public social reaction to the TechCrunch / Yahoo framing: FERC gave data centers a faster interconnection path but did not solve the underlying power-supply shortage." },
    reddittech: { label: "r/technology thread: “Federal regulators order grid operators to speed power…”", org: "Reddit", tier: "secondary", url: "https://www.reddit.com/r/technology/comments/1u9ir0r/federal_regulators_order_grid_operators_to_speed/", captured: "2026-06-29", note: "Public tech-community reaction to AP coverage: the order is read through AI demand, local backlash, affordability, and whether fast interconnection shifts costs or risks elsewhere." },

    // ---- News-refresh sources (news-tracks-plan.md, capture 2026-07-28) --------------------------
    // Every record here carries `published` (the outlet's own date) because it is cited from a track,
    // filing-matrix, or wave-2 Discourse surface, where "when was this said" is load-bearing. Enforced
    // by tests/data.test.mjs. federalregister.gov serves its HTML through a bot wall; its JSON API and
    // full_text endpoints are open, so the FR notices below were read from the full_text .txt files.
    frAD267: {
      label: "“PJM Governance and Stakeholder Reforms; Notice of Commission-Led Technical Conference”",
      org: "FERC, via the Federal Register (91 FR, Doc. 2026-09924)",
      tier: "ferc",
      url: "https://www.federalregister.gov/documents/2026/05/18/2026-09924/pjm-governance-and-stakeholder-reforms-notice-of-commission-led-technical-conference",
      textUrl: "https://www.federalregister.gov/documents/full_text/text/2026/05/18/2026-09924.txt",
      captured: "2026-07-28",
      published: "2026-05-18",
      note: "Primary source establishing Docket AD26-7-000 and the conference date. Read from the Federal Register full-text endpoint: the conference “will convene on Thursday, July 23, 2026, in the Kevin J. McIntyre Commission Meeting Room” at FERC, on PJM’s “governance and stakeholder process, with a particular focus on identifying and evaluating actionable reforms.”",
    },
    frAD267s3: {
      label: "“PJM Governance and Stakeholder Reforms; Third Supplemental Notice of Commission-Led Technical Conference”",
      org: "FERC, via the Federal Register (Doc. 2026-14691)",
      tier: "ferc",
      url: "https://www.federalregister.gov/documents/2026/07/21/2026-14691/pjm-governance-and-stakeholder-reforms-third-supplemental-notice-of-commission-led-technical",
      captured: "2026-07-28",
      published: "2026-07-21",
      note: "Last of three supplemental notices (2026-06-10, 2026-07-08, 2026-07-21) updating the AD26-7-000 agenda and panelists. Confirms the notice trail via the Federal Register API document search.",
    },
    isonews0629: {
      label: "“ISO-NE provides update on compliance with FERC large loads order”",
      org: "ISO New England (ISO Newswire)",
      tier: "secondary",
      url: "https://isonewswire.com/2026/06/29/iso-ne-provides-update-on-compliance-with-ferc-large-loads-order/",
      captured: "2026-07-28",
      published: "2026-06-29",
      note: "First-party RTO channel. ISO-NE and the region’s transmission owners “intend to request a 90-day abeyance as part of compliance with a show cause order”; if granted, interconnection-process changes would be filed by November 16, 2026 instead of the August 17 deadline.",
    },
    isonews0721: {
      label: "“Update on ISO-NE compliance with FERC large and co-located loads order”",
      org: "ISO New England (ISO Newswire)",
      tier: "secondary",
      url: "https://isonewswire.com/2026/07/21/update-on-iso-ne-compliance-with-ferc-large-and-co-located-loads-order/",
      captured: "2026-07-28",
      published: "2026-07-21",
      note: "First-party RTO channel reporting ISO-NE’s 30-day informational filing: the region’s outline points toward “requiring new large loads to bring incremental new generation” and “not procuring capacity through the regional capacity market to serve these large loads.” The eLibrary accession is not yet confirmed, so the filing renders as press-reported.",
    },
    udgov: {
      label: "“FERC will impose reforms if PJM fails to adopt changes by September, chairman warns”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/ferc-pjm-governance-reforms-data-centers-capacity-market/826140/",
      captured: "2026-07-28",
      published: "2026-07-24",
      note: "Report from the July 23 AD26-7-000 technical conference. Source of the Swett and LaCerte quotes shown on the site; snippets captured in sources/news-evidence.json and swept by tools/verify-quotes.mjs.",
    },
    pjmbra: {
      label: "“PJM Capacity Auction Procures 138,318 MW of Generation Resources”",
      org: "PJM Interconnection (news release PDF)",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/newsroom/2026-releases/20260714-pjm-capacity-auction-procures-138318-mw-generation-resources.pdf",
      captured: "2026-07-28",
      published: "2026-07-14",
      note: "First-party release for the 2028/2029 Base Residual Auction: cleared at the $325/MW-day cap for the whole footprint, 138,318 MW procured, $16.4B total cost, and 6,831 MW short of the 20% installed reserve margin target. The release is market context for the orders and was filed in none of them.",
    },
    // ---- News-refresh sources (capture 2026-08-03) ----------------------------------------------
    elibrary0803: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72, EL25-49-002, AD26-7-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-08-03",
      undated: true,
      note: "eLibrary's Angular docket-sheet UI (https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=<docket>) is Cloudflare-gated to automated fetch; each of the eight dockets below was read directly in an authenticated browser session on 2026-08-03 and every accession cited from it cross-checked against its own docket-sheet row (organization, filed date, description). This is the first sweep with any eLibrary-confirmed (filed-verified) accessions.",
    },

    // ---- News-refresh sources (capture 2026-08-09) ----------------------------------------------
    elibrary0809: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72, EL25-49-000, AD26-7-000, ER26-3380-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-08-09",
      undated: true,
      note: "Same authenticated-browser route as elibrary0803, re-run against all nine dockets for every filing dated on or after August 3, 2026, plus a full re-sweep of each §206 docket and EL25-49-000 for any rehearing filing dated on or before July 20 (open queue item from the 2026-08-03 refresh). Found: American Municipal Power's answer opposing MISO's abeyance motion (20260807-5199); Silver Run Electric's separate PJM abeyance motion (20260803-5261); the Indicated PJM Transmission Owners' and, jointly, Exelon and FirstEnergy's July 20 rehearing/clarification requests against the PJM order and the E-2 order, known only through Constellation Energy's Aug 4 answer (20260804-5163), which quotes, dates and captions both requests as filed in Docket No. EL26-67-000 and Docket No. EL25-49-000 et al. respectively; a keyword search of EL26-67's own eLibrary docket sheet for the underlying requests themselves found nothing, a false negative we could not explain this session; the same keyword search found no rehearing filing in the other five §206 dockets, unverified beyond that search; and PJM's ER26-3380 backstop-auction filing (20260731-5214) with its intervenor list.",
    },
    // ---- Sweep additions (capture 2026-08-23) --------------------------------------------------
    vagov: {
      label: "\u201cGovernor Spanberger on the SCC order directing Dominion to assign data-center transmission costs\u201d",
      org: "Office of the Governor of Virginia",
      tier: "secondary",
      url: "https://www.governor.virginia.gov/newsroom/news-releases/2026/august-releases/name-1122241-en.html",
      published: "2026-08-10",
      captured: "2026-08-23",
      note: "First-party. The Virginia State Corporation Commission directed Dominion to develop a tariff assigning transmission infrastructure costs directly to data centers and other large loads rather than spreading them across all ratepayers. The release does not mention FERC or PJM.",
    },
    njgov: {
      label: "\u201cGovernor Sherrill signs the Data Center Fair Share Act (S731/A796)\u201d",
      org: "Office of the Governor of New Jersey",
      tier: "secondary",
      url: "https://www.nj.gov/governor/news/2026/approved/20260707a.shtml",
      published: "2026-07-07",
      captured: "2026-08-23",
      note: "First-party. Creates a data-center ratepayer class, requires large loads to curtail before residential customers when the grid is strained, and creates a retail program letting large loads offset capacity obligations by funding demand reduction elsewhere.",
    },

    udsee1116: {
      label: "“FERC’s Lindsay See on large loads, Western markets and affordability”",
      org: "Utility Dive",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/ferc-lindsay-see-large-loads-western-markets-affordability/874736/",
      published: "2026-11-16",
      captured: "2026-11-18",
      note: "Q&A with Commissioner See. The site quotes only her answers as printed; the article’s framing of her views is the reporter’s.",
    },
    ee0724: {
      label: "“FERC warns PJM’s power market players against inaction”",
      org: "E&E News",
      tier: "secondary",
      url: "https://www.eenews.net/articles/ferc-warns-pjms-power-market-players-against-inaction/",
      published: "2026-07-24",
      captured: "2026-11-18",
      note: "Coverage of the Jul 23 AD26-7-000 conference; quotes Swett and LaCerte directly.",
    },
    udlacerte: {
      label: "\u201cFERC\u2019s LaCerte says PJM stakeholder process is broken\u201d",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/pjm-interconnection-stakeholders-ferc-lacerte/824832/",
      published: "2026-07-09",
      captured: "2026-08-23",
      note: "Commissioner LaCerte at a WIRES meeting in Philadelphia, two weeks before the AD26-7 conference. A different event and a different article from udgov; the site quotes only the words inside Utility Dive\u2019s own inner quotation marks. Snippet in sources/news-evidence.json.",
    },
    mdcong: {
      label: "Maryland Congressional Delegation letter to FERC Chairman Swett on PJM transmission cost allocation",
      org: "Office of U.S. Senator Chris Van Hollen",
      tier: "secondary",
      url: "https://www.vanhollen.senate.gov/imo/media/doc/maryland_congressional_delegation_letter_to_ferc_on_pjm_transmission_costs.pdf",
      published: "2026-07-27",
      captured: "2026-08-23",
      note: "Nine signatories: Senators Van Hollen and Alsobrooks and Representatives Hoyer, Mfume, Raskin, Ivey, Elfreth, McClain Delaney and Olszewski. Read directly from the signed PDF with fitz rather than from a summary. Cites $22 billion in PJM projects advanced principally to serve data centers, roughly $2 billion of it allocated to Maryland ratepayers, and an estimated $1.6 billion on Maryland bills over ten years. Asks for relief as requested in the Maryland Office of People\u2019s Counsel complaint at Docket EL26-63.",
    },
    csis: {
      label: "\u201cLarge Load Reform: How Prepared Are U.S. Grid Operators for the AI Era?\u201d",
      org: "CSIS (Majkut, Garcia, Gilchrist, Jaffal)",
      tier: "secondary",
      url: "https://www.csis.org/analysis/large-load-reform-how-prepared-are-us-grid-operators-ai-era",
      published: "2026-07-09",
      captured: "2026-08-23",
      note: "Scores all six operators against the five reform categories in a 30-box matrix and finds only 6 boxes plausibly sufficient, with none of the six likely to pass cleanly. Published three weeks after the orders and six weeks before the abeyance.",
    },
    enverus: {
      label: "\u201cWho the FERC Is Ready? Grading Grid Readiness for Large Loads\u201d",
      org: "Enverus Intelligence Research (Juan Arteaga)",
      tier: "secondary",
      url: "https://www.enverus.com/newsroom/who-the-ferc-is-ready-grading-grid-readiness-for-large-loads/",
      published: "2026-08-12",
      captured: "2026-08-23",
      note: "Analyst assessment published two days before the abeyance grant. Reads SPP as the only region with FERC-approved large-load tariffs, with PJM partially there through co-location and MISO\u2019s measures not yet in tariff.",
    },

    // ---- News-refresh sources (capture 2026-08-23) ----------------------------------------------
    elibrary0823: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72, EL25-49-000/-002, AD26-7-000, ER26-3380-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-08-23",
      undated: true,
      note: "Same authenticated-browser route as elibrary0803 and elibrary0809, re-run against every docket for filings dated on or after August 9, 2026, plus an eLibrary general search by applicant and date that located the two August 17 co-location compliance filings under their own ER dockets (they do not appear on the EL25-49 sheets). Method correction carried into this sweep: the earlier extraction read only the LAST page of a docket sheet. eLibrary sorts ascending by filed date, so recent rows sit at the end, but when recent activity is larger than the final page's row count the tail of the previous page is also recent and was being dropped. Re-running with rows accumulated across every page changed AD26-7 from 35 to 67 filings since August 9 and EL26-69 from 2 to 4. Every accession cited from this sweep was read off its own docket-sheet row, and each of the six abeyance orders, both errata and both August 17 compliance transmittals was downloaded and read in full.",
    },
    abeyance0814: {
      label: "The six abeyance orders of August 14, 2026 (196 FERC ¶ 61,128 to 61,133)",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-08-14",
      captured: "2026-08-23",
      note: "Five letter orders and one full order, all issued August 14, 2026, holding each of the six §206 show cause proceedings in abeyance. The orders: EL26-68 SPP 196 FERC ¶ 61,128 (20260814-3060), EL26-67 PJM ¶ 61,129 (20260814-3059), EL26-69 NYISO ¶ 61,130 (20260814-3068), EL26-71 CAISO ¶ 61,131 (20260814-3061, an Order Granting Rescission and Abeyance Requests), EL26-72 ISO-NE ¶ 61,132 (20260814-3056), EL26-70 MISO ¶ 61,133 (20260814-3058). Each was downloaded from its own eLibrary accession and read in full; the deadline, citation and per-docket detail quoted on this site come from those texts, not from a description field.",
    },
    caisostraw: {
      label: "“Large Loads Initiative: Straw proposal posted, meeting on 8/19/26”",
      org: "California ISO",
      tier: "secondary",
      url: "https://www.caiso.com/notices/large-loads-initiative-straw-proposal-posted-meeting-on-8-19-26",
      published: "2026-08-12",
      captured: "2026-08-23",
      note: "CAISO's own notice, first-party. Confirms the straw proposal was posted August 12, 2026 and a public stakeholder meeting held August 19, and states that after the June 18 show cause order the Large Loads Initiative, launched January 2026, is the primary forum for evaluating tariff, policy and process changes. Its listed topics are transmission service to eligible customers on behalf of large loads, cost-shifting risk among transmission customers, co-location and behind-the-meter generation, and extending the new transmission services. Secondary coverage attributes named services and a 50 MW definition to the proposal document itself; that is a lead, not confirmed here, and stays in the verification queue.",
    },

    elibraryRM264sheet: {
      label: "FERC eLibrary docket sheet: RM26-4-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=RM26-4&sub_docket=000",
      captured: "2026-12-19",
      undated: true,
      note: "Read in full (453 rows) on Dec 19, 2026. Since Oct 15 the sheet adds four individual comments, Persistence Analytics Group's Dec 2 comments and two Dec 16 interventions cross-filed from MISO's ER27-527 (Appian Way Energy Partners, Energy Trading Institute). No FERC issuance.",
    },
    // ---- Sources added by the 2026-10-08 refresh --------------------------------------------------
    elibrary1008: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72 (-000 and -001), EL25-49-000 and -002, ER26-1479-002, AD26-7-000, RM26-4-000, ER26-3380-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-10-08",
      undated: true,
      note: "Authenticated-browser route again (tools/elibrary-sweep.js, every page of every sheet, cutoff Aug 22). New this sweep: the -001 sub-docket. Rehearing and clarification requests are docketed under EL26-67-001, not the -000 sheet, so a sweep of the -000 sheet alone missed both the Sep 21 order and the Jul 17 and Jul 20 requests it disposed of. The companion docket EL26-108 was not swept. EL26-68-001 and EL26-72-001 returned no rows; EL26-69-001, -70-001 and -71-001 each hold Eolian\u2019s request, a notice of denial by operation of law (Aug 20) and the Sep 21 dismissal order, read from the docket sheet only. A general eLibrary keyword search for \u00a7205 large-load filings from other applicants was attempted and did not submit, so the absence of one is not established.",
    },
    rehearing0921: {
      label: "Order Dismissing Requests for Rehearing and Clarification, EL26-67-001 (196 FERC \u00b6 61,214)",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20260921-3020",
      published: "2026-09-21",
      captured: "2026-10-08",
      note: "Accession 20260921-3020, read in full from PJM's copy of the order (PJM publishes FERC orders in its docket on pjm.com, open to automated fetch) and committed as sources/text/abeyance/order-el26-67-001-pjm-rehearing.txt.",
      text: "sources/text/abeyance/order-el26-67-001-pjm-rehearing.txt", // the Discourse quote on the dismissal is checked against this file
    },
    backstop0929: {
      label: "Order Accepting Reliability Backstop Procurement and Establishing Further Procedures, ER26-3380 and EL26-108 (196 FERC \u00b6 61,245)",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20260929-3099",
      published: "2026-09-29",
      captured: "2026-10-08",
      note: "Accession 20260929-3099, 97 pages including four separate concurrences, read in full from PJM's copy and committed as sources/text/abeyance/order-er26-3380-pjm-backstop.txt. Every quotation from the order and the concurrences on this site is verified against that text.",

      text: "sources/text/abeyance/order-er26-3380-pjm-backstop.txt", // Swett and See concurrence quotes in Discourse are checked against this file
    },
    pjmvote0930: {
      label: "PJM informational filing in AD26-7-000 on the Sept 30 Members Committee vote",
      org: "PJM Interconnection (filed at FERC, accession 20261001-5164)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261001-5164",
      published: "2026-09-30",
      captured: "2026-10-08",
      note: "Two-page letter signed by Asim Z. Haque and Christopher C. O\u2019Hara, first-party. Dated Sept 30 and docketed at FERC Oct 1; the published date is the letter date. Committed as sources/text/abeyance/filing-ad26-7-pjm-governance-vote.txt. It is PJM's account of the vote; the states dispute that the result is satisfactory.",
    },
    opsi0929: {
      label: "Letter from the Organization of PJM States and the PJM Governors\u2019 Collaborative to the PJM Board, Sept 29, 2026",
      org: "OPSI and PJM Governors\u2019 Collaborative (posted by PJM)",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/who-we-are/public-disclosures/2026/20260930-opsi-and-governors-collaborative-letter-to-the-pjm-board-concerning-the-members-governance-term-sheet.pdf",
      published: "2026-09-29",
      captured: "2026-10-08",
      note: "One-page letter to Board Chair Paula Conboy dated the day before the Members Committee vote. Read in full from the PDF; the PDF text is not committed, and the one quoted sentence is held in sources/news-evidence.json.",
    },
    doe1007: {
      label: "Notice of Intervention and Statement of Position of the U.S. Department of Energy, ER26-3380 and EL26-108",
      org: "U.S. Dept. of Energy (filed at FERC, accession 20261007-5181)",
      tier: "doe",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-07",
      captured: "2026-10-08",
      note: "Nine pages, downloaded from eLibrary and committed as sources/text/abeyance/statement-er26-3380-doe.txt.",
    },

    frgov0804: {
      label: "“PJM Governance and Stakeholder Reforms; Notice Requesting Post-Conference Comment”",
      org: "FERC, via the Federal Register (91 FR 49430, Doc. 2026-15781)",
      tier: "ferc",
      url: "https://www.federalregister.gov/documents/2026/08/04/2026-15781/pjm-governance-and-stakeholder-reforms-notice-requesting-post-conference-comment",
      textUrl: "https://www.federalregister.gov/documents/full_text/text/2026/08/04/2026-15781.txt",
      captured: "2026-08-09",
      published: "2026-08-04",
      note: "Read from the Federal Register full-text endpoint (the HTML page bot-blocks automated fetch). Sets the post-conference comment deadline at Friday, August 21, 2026, and states that a future notice will establish an Alternative Dispute Resolution forum commencing September 1, 2026.",
    },
    udbackstop: {
      label: "“PJM files backstop capacity auction plan at FERC to meet capacity shortfall”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/pjm-backstop-capacity-auction-ferc-data-centers/826792/",
      captured: "2026-08-09",
      published: "2026-08-03",
      note: "Reports PJM's July 31 filing in Docket ER26-3380: a one-time reliability backstop auction (targeted for September 30 to October 21, 2026) at a $555/MW-day price cap, up to $20 billion for new power plants, targeting the same 6,831 MW shortfall as the July 14 capacity auction. Cross-checked against the docket's own filing and intervenor list on eLibrary (elibrary0809).",
    },
    // --- 2026-10-19 refresh -----------------------------------------------------------------------
    llorder1009: {
      label: "Order Accepting Tariff Revisions in Part and Rejecting Tariff Revisions in Part, ER26-3515-000 (197 FERC ¶ 61,019)",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261009-3055",
      published: "2026-10-09",
      captured: "2026-10-19",
      note: "Accession 20261009-3055, 57 pages including Commissioner Rosner's concurrence, read in full from PJM's copy of the order and committed as sources/text/abeyance/order-er26-3515-pjm-large-load.txt. Every quotation from it on this site is verified against that text.",
      text: "sources/text/abeyance/order-er26-3515-pjm-large-load.txt", // the one file a quote citing this source must come from
    },
    rehearing0921x4: {
      label: "Orders Dismissing Request for Rehearing and Clarification, EL26-69-001, EL26-70-001, EL26-71-001 and EL26-72-001 (196 FERC ¶ 61,215 to 61,218)",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-09-21",
      captured: "2026-09-24",
      note: "Accessions 20260921-3056 (ISO-NE, ¶ 61,215), -3019 (CAISO, ¶ 61,216), -3047 (MISO, ¶ 61,217) and -3021 (NYISO, ¶ 61,218). Extracted in an authenticated eLibrary browser session on 2026-09-24 on a branch that was never merged, and re-homed in sources/text/abeyance/ on 2026-10-19 after that branch's text of the PJM order was checked sentence for sentence against PJM's hosted copy. No second copy of these four exists in this environment to check them against; the manifest says so.",
    },
    udive1012: {
      label: "“FERC rejects most of PJM’s large load interconnection plan”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/ferc-pjm-large-load-interconnection-iras-byonc/832716/",
      published: "2026-10-12",
      captured: "2026-10-19",
      note: "Read end to end. Source of the PJM spokesman's and the Jefferies analysts' reactions quoted on the site; snippets in sources/news-evidence.json. Everything it attributes to the order itself was checked against the order text instead.",
    },
    appa1013: {
      label: "“FERC Accepts Elements of PJM Proposal Tied to Large Loads, Rejects Others”",
      org: "American Public Power Association (Paul Ciampoli)",
      tier: "secondary",
      url: "https://www.publicpower.org/periodical/article/ferc-accepts-elements-pjm-proposal-tied-large-loads-rejects-others",
      published: "2026-10-13",
      captured: "2026-10-19",
      note: "Trade-association report on the Oct 9 order. Used as a second read of what the order accepted and rejected; not quoted.",
    },
    pjmmc1022: {
      label: "“Tariff, Section 9.2(b) Stakeholder Consultation of Upcoming 205 Filing on Reliability Backstop Procurement” (Special Members Committee, Oct 22, 2026)",
      org: "PJM Interconnection (staff presentation)",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261022-special/item-01---1-tariff-section-92b-stakeholder-consultation-of-upcoming-205-filing-on-reliability-backstop-procurement---presentation.pdf",
      published: "2026-10-15",
      captured: "2026-10-19",
      note: "Eighteen slides posted with the Oct 22 agenda (agenda dated as of Oct 15). First-party for PJM's own account of its Oct 12 motion and Oct 29 filing plan, the three issues the refiling will address, and a proposed 2027 procurement calendar. Snippet in sources/news-evidence.json.",
    },
    pjmto1009: {
      label: "Notice of PJM Transmission Owners Consultation with the Members Committee Regarding Proposed Revisions to the PJM Tariff",
      org: "PJM Transmission Owners Agreement Administrative Committee",
      short: "PJM TOs",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261028/20261028-notice-of-pjm-transmission-owners-consultation-with-the-members-committee---informational-posting-only.pdf",
      published: "2026-10-09",
      captured: "2026-10-19",
      note: "Ten-page notice dated Oct 9, posted with the Oct 28 Members Committee materials. First-party: the transmission owners' own written commitment to a §205 filing on or before Nov 16 covering both EL26-67 and their EL25-49 compliance obligation. Snippet in sources/news-evidence.json.",
    },
    isone1009: {
      label: "“Large Loads Integration Proposal Information” (summary, last update October 9, 2026)",
      org: "ISO New England",
      tier: "secondary",
      url: "https://www.iso-ne.com/static-assets/documents/100040/large_loads_integration_proposal_information_summary_10.09.26.pdf",
      published: "2026-10-09",
      captured: "2026-10-19",
      note: "ISO-NE's own one-page summary of the NEPOOL workstreams. First-party for its statement that the ISO and the PTO Administrative Committee will submit a §205 filing by Nov 16, 2026. Snippet in sources/news-evidence.json.",
    },
    caisodfp0924: {
      label: "“Large Loads Initiative: Draft final proposal and draft tariff language posting, meetings on 10/1/26 and 10/19/26”",
      org: "California ISO",
      tier: "secondary",
      url: "https://www.caiso.com/notices/large-loads-initiative-draft-final-proposal-and-draft-tariff-language-posting-meetings-on-10-1-26-and-10-19-26",
      published: "2026-09-24",
      captured: "2026-10-19",
      note: "CAISO's own notice, first-party for the schedule: draft final proposal and draft tariff language posted Sept 24, stakeholder meeting Oct 1, comments due Oct 15, a tariff-language meeting Oct 19, and presentation to the Board of Governors anticipated Oct 28. The proposal PDF itself was not read this sweep.",
    },
    udive1005: {
      label: "“MISO proposes fast-track large load, generation study process”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/miso-large-load-generation-study-lars-ferc/832114/",
      published: "2026-10-05",
      captured: "2026-10-19",
      note: "Reports MISO's Oct 2 §205 filing (eLibrary accession 20261002-5074) proposing a Large Load Addition Resource Study, and that MISO asked FERC to decide by Dec 2. The filing itself was not read; the article does not give its docket number, which the Oct 20 eLibrary sweep found on the accession's own information page (misolars1002): ER27-25-000, described there as the LARS tariff filing to be effective Dec 2, 2026. Snippet in sources/news-evidence.json.",
    },
    udive1008: {
      label: "“DOE presses PJM on ratepayer protections from large load costs”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/doe-pjm-ferc-ratepayer-protection-large-load-data-center/832479/",
      published: "2026-10-08",
      captured: "2026-10-19",
      note: "Reports DOE's Oct 7 statement of position and, from a PJM spokesman, that PJM intends to file a revised backstop proposal by Oct 29 and will consult members at a special Members Committee meeting on Oct 22. Both later confirmed by PJM's own Oct 22 agenda and presentation (pjmmc1022).",
    },
    pjmil0930: {
      label: "“FERC Accepts PJM Reliability Backstop Proposal”",
      org: "PJM Inside Lines",
      tier: "secondary",
      url: "https://insidelines.pjm.com/ferc-accepts-pjm-reliability-backstop-proposal/",
      published: "2026-09-30",
      captured: "2026-10-19",
      note: "PJM's own statement on the Sept 29 order. Snippet in sources/news-evidence.json.",
    },
    pjmil0910: {
      label: "“PJM Proposes Reliability Standards to Manage Large Load Disconnection Events”",
      org: "PJM Inside Lines",
      tier: "secondary",
      url: "https://insidelines.pjm.com/reliability-standards-to-manage-large-load-disconnection-events-proposed-by-pjm/",
      published: "2026-09-10",
      captured: "2026-10-19",
      note: "PJM's own account of the Sept 8 Planning Committee proposal on large-load ride-through, which it ties to the June 18 order's ramp-rate and ride-through concern and says it plans to file at FERC in November. Snippet in sources/news-evidence.json.",
    },
    pjmmc1016: {
      label: "“Roadmap to Posted Redlines” and agenda, Governance and Stakeholder Process Page Turn Workshop (Oct 16, 2026)",
      org: "PJM Interconnection",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261016-governance/item-01---roadmap-to-posted-redlines.pdf",
      published: "2026-10-13",
      captured: "2026-10-19",
      note: "Twelve-page roadmap to the Operating Agreement and Tariff redlines PJM posted Oct 13 to implement the term sheet the Members endorsed Sept 30, walked through at an Oct 16 workshop. The redlines are a stakeholder draft that has not been filed at FERC.",
    },
    fr1014: {
      label: "Sunshine Act Meeting Notice (October 15, 2026 open meeting), 2026-20998",
      org: "Federal Register (FERC)",
      tier: "ferc",
      url: "https://www.federalregister.gov/documents/2026/10/14/2026-20998/sunshine-act-meeting-notice",
      published: "2026-10-14",
      captured: "2026-10-19",
      note: "Read from the full_text endpoint. The Oct 15 agenda lists no item in EL26-67 to EL26-72, EL25-49, AD26-7, ER26-3380, EL26-108 or RM26-4.",
    },
    frEL26108: {
      label: "PJM Interconnection, L.L.C.; Notice of Institution of Section 206 Proceeding and Refund Effective Date, EL26-108-000, 2026-20421",
      org: "Federal Register (FERC)",
      tier: "ferc",
      url: "https://www.federalregister.gov/documents/2026/10/06/2026-20421/pjm-interconnection-llc-notice-of-institution-of-section-206-proceeding-and-refund-effective-date",
      published: "2026-10-06",
      captured: "2026-10-19",
      note: "Read from the full_text endpoint. Sets the EL26-108 refund effective date at the date of publication, Oct 6, 2026, and the intervention window at 21 days from the Sept 29 order.",
    },
    // --- 2026-10-20 commentary sweep ---------------------------------------------------------------
    // Outside commentary on the June 18 orders and their aftermath. X posts were read in a logged-in
    // browser and re-confirmed through X's public oEmbed endpoint; every other page was fetched and read.
    // Each displayed quote is held, with its snippet, in sources/news-evidence.json or voices-evidence.json.
    naruc0618: {
      label: "“NARUC Issues Initial Response to FERC’s Orders on Large Loads”",
      org: "National Association of Regulatory Utility Commissioners",
      short: "NARUC",
      tier: "secondary",
      url: "https://pubs.naruc.org/pub/A037DD09-A293-2927-B215-CD0CBE9FC0A4",
      published: "2026-06-18",
      captured: "2026-10-20",
      note: "One-page statement by NARUC President Ann Rendahl (Washington Utilities and Transportation Commission), dated June 18, 2026. Read in full from the PDF.",
    },
    hklaw0623: {
      label: "“FERC Advances New Oversight Framework for Large Loads and Co-Located Generation”",
      org: "Holland & Knight",
      tier: "secondary",
      url: "https://www.hklaw.com/en/insights/publications/2026/06/ferc-advances-new-oversight-framework-for-large-loads",
      published: "2026-06-23",
      captured: "2026-10-20",
      note: "Law-firm alert by Ronan J. Gulstone, Paul F. Forshay, Mark C. Kalpin, Willie L. Phillips Jr., Graham T. Coates, Brendan H. Connors and Nic Martell (no titles given on the page). Read end to end.",
    },
    hunton0626: {
      label: "“FERC ‘Show Cause Orders’ Seek to Accelerate Large Load Interconnections to the Grid”",
      org: "Hunton Andrews Kurth (The Nickel Report)",
      short: "Hunton Andrews Kurth",
      tier: "secondary",
      url: "https://www.hunton.com/the-nickel-report/ferc-show-cause-orders-seek-to-accelerate-large-load-interconnections-to-the-grid",
      published: "2026-06-26",
      captured: "2026-10-20",
      note: "Law-firm alert by Ted J. Murphy, partner. Read end to end. Notes that FERC encouraged §205 filings and warned it would not grant abeyances reflexively.",
    },
    baker0630: {
      label: "“Speed to Power: FERC Gives Grid Operators Flexibility to Respond to Hyperscale Load Concerns”",
      org: "Baker Donelson",
      tier: "secondary",
      url: "https://www.bakerdonelson.com/speed-to-power-ferc-gives-grid-operators-flexibility-to-respond-to-hyperscale-load-concerns",
      published: "2026-06-30",
      captured: "2026-10-20",
      note: "Law-firm alert by J. Ashley Cooper, Leopoldo J. Yanez and J. Boone Aiken IV. Read end to end. Expects the region-by-region route to yield faster and more tailored reform.",
    },
    norrisx0622: {
      label: "Tyler Norris on the June 18 orders’ flexible service options (X post, Jun 22, 2026)",
      org: "Tyler Norris on X",
      tier: "secondary",
      url: "https://x.com/tylerhnorris/status/2069198472990110072",
      published: "2026-06-22",
      captured: "2026-10-20",
      note: "Text confirmed through X’s oEmbed endpoint; the post continues past the quoted sentence.",
    },
    rmi0706: {
      label: "“Understanding FERC’s Large Load Orders”",
      org: "RMI",
      tier: "secondary",
      url: "https://rmi.org/resources/understanding-fercs-large-load-orders/",
      published: "2026-07-06",
      captured: "2026-10-20",
      note: "Explainer by Sarah Wang (Senior Associate) and Tyler Farrell (Manager). Read end to end. Its 69 kV observation matches the order text: the suggested definition reaches facilities taking service above 69 kV.",
    },
    mdopc0717: {
      label: "“OPC asks federal regulators to expand and clarify ‘show cause’ order on PJM data centers”",
      org: "Maryland Office of People’s Counsel",
      short: "Maryland OPC",
      tier: "secondary",
      url: "https://content.govdelivery.com/accounts/MDOPC/bulletins/420fd48",
      published: "2026-07-17",
      captured: "2026-10-20",
      note: "OPC’s own release on its July 17 filing in EL26-67, joined by the Office of the Ohio Consumers’ Counsel, the Delaware Division of the Public Advocate and the Office of the Illinois Attorney General. Quotes People’s Counsel David S. Lapp. The filing itself was not read; FERC’s Sept 21 order disposes of it as a rehearing request (rehearing0921).",
    },
    peskoe0720: {
      label: "Ari Peskoe on the four-state consumer advocates’ filing (X post, Jul 20, 2026)",
      org: "Ari Peskoe on X",
      tier: "secondary",
      url: "https://x.com/AriPeskoe/status/2079226485626249625",
      published: "2026-07-20",
      captured: "2026-10-20",
      note: "Harvard Law School Electricity Law Initiative. Text confirmed through X’s oEmbed endpoint.",
    },
    udadvocates0721: {
      label: "“FERC fails to shield PJM consumers from data center transmission costs: ratepayer advocates”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/ferc-data-center-pjm-transmission-costs/825760/",
      published: "2026-07-21",
      captured: "2026-10-20",
      note: "Read end to end. Reports the July 17 filings: the Delaware, Illinois, Maryland and Ohio advocates jointly, and the Pennsylvania Office of Consumer Advocate separately. Quotes the filings as printed.",
    },
    peskoe0723: {
      label: "Ari Peskoe on upgrade-cost sharing after the June orders (X post, Jul 23, 2026)",
      org: "Ari Peskoe on X",
      tier: "secondary",
      url: "https://x.com/AriPeskoe/status/2080348438655295648",
      published: "2026-07-23",
      captured: "2026-10-20",
      note: "Text confirmed through X’s oEmbed endpoint.",
    },
    wypr0826: {
      label: "“PJM looks to implement key data center regulations, Maryland energy stakeholders have mixed feelings”",
      org: "WYPR",
      tier: "secondary",
      url: "https://www.wypr.org/wypr-news/2026-08-26/pjm-looks-to-implement-key-data-center-regulations-maryland-energy-stakeholders-have-mixed-feelings",
      published: "2026-08-26",
      captured: "2026-10-20",
      note: "Read end to end. Reactions to PJM’s backstop proposal as filed (ER26-3380), before FERC’s Sept 29 order: NRDC’s Claire Lang-Ree and Maryland People’s Counsel David Lapp.",
    },
    peskoe0930: {
      label: "Ari Peskoe on FERC’s backstop cost-allocation concerns (X post, Sept 30, 2026)",
      org: "Ari Peskoe on X",
      tier: "secondary",
      url: "https://x.com/AriPeskoe/status/2105250742596784234",
      published: "2026-09-30",
      captured: "2026-10-20",
      note: "Text confirmed through X’s oEmbed endpoint. The post does not name the order; the day and subject match the Sept 29 backstop order.",
    },
    doe1009: {
      label: "“Energy Department Supports FERC’s Call for PJM to Protect Ratepayers and Build More Reliable Power”",
      org: "U.S. Department of Energy",
      tier: "doe",
      url: "https://www.energy.gov/articles/energy-department-supports-fercs-call-pjm-protect-ratepayers-and-build-more-reliable-power",
      published: "2026-10-09",
      captured: "2026-10-20",
      note: "DOE’s release on its Oct 7 statement of position in ER26-3380 (doe1007). Quotes Secretary Chris Wright and Deputy Secretary James P. Danly. Read in full. The page displays October 9, 2026; its datePublished metadata says Oct 8, and the displayed date is used.",
    },
    dennisx1012: {
      label: "Jeff Dennis thread on FERC’s Oct 9 order on PJM’s large-load package (X, Oct 12, 2026)",
      org: "Jeff Dennis on X",
      tier: "secondary",
      url: "https://x.com/EnergyLawJeff/status/2109669734568304766",
      published: "2026-10-12",
      captured: "2026-10-20",
      note: "Thread opener; text confirmed through X’s oEmbed endpoint. Post 6/ (https://x.com/EnergyLawJeff/status/2109673298606870992) notes FERC did not address PJM’s argument that its service matched SPP’s approved CHILLS construct; that is his reading, not checked against the order.",
    },
    konidena1012: {
      label: "“FERC’s rejection of PJM’s IRAS proposal requires a second glance.”",
      org: "Rao Konidena (Rao’s Newsletter)",
      short: "Rao Konidena",
      tier: "secondary",
      url: "https://raokonidena.substack.com/p/fercs-rejection-of-pjms-iras-proposal",
      published: "2026-10-12",
      captured: "2026-10-20",
      note: "Substack post walking through the Oct 9 order’s jurisdictional, curtailment and capacity-accreditation grounds. Read end to end.",
    },
    latitude1013: {
      label: "“FERC rejected PJM’s data center curtailment plan. What’s next for BYOC?”",
      org: "Latitude Media (Maeve Allsup)",
      tier: "secondary",
      url: "https://www.latitudemedia.com/news/ferc-rejected-pjms-data-center-curtailment-plan-whats-next-for-byoc/",
      published: "2026-10-13",
      captured: "2026-10-20",
      note: "Read end to end. Quotes Mary Yang, former regulatory counsel for PJM and chief operating officer at 804 Advisory. Its quotation of Commissioner Rosner’s Oct 9 concurrence was checked against the order text instead.",
    },
    udduke1013: {
      label: "“FERC approves Duke large load transmission rules despite cost-shift concerns”",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/ferc-duke-energy-large-load-tariff-nitsa/832847/",
      published: "2026-10-13",
      captured: "2026-10-20",
      note: "Read end to end. Reports the Oct 9 Duke Energy Carolinas order (ER26-2691) and its separate statements. The order itself was read on Oct 20 (dukeorder1009), and the Rosner and Chang lines on this site are quoted from it, not from this report; Utility Dive lowercases “Commission” in the Rosner line, the order does not. The Duke order is outside the RTOs and not one of the six show cause dockets.",
    },
    enb1013: {
      label: "“FERC Rejects Most of PJM’s Data Center Plan, and the $29.4 Billion Question of Who Pays Is Still Open”",
      org: "Energy News Beat (Stuart Turley)",
      tier: "secondary",
      url: "https://energynewsbeat.co/ai/ferc-rejects-most-of-pjms-data-center-plan-and-the-29-4-billion-question-of-who-pays-is-still-open/",
      published: "2026-10-13",
      captured: "2026-10-20",
      note: "Opinion post by the host of the Energy News Beat podcast. Lower authority than the trade press cited here; used only as one side of a media line, never quoted.",
    },
    nyangon1013: {
      label: "Joe Nyangon on FERC’s Oct 9 rejection of PJM’s large-load plan (X post, Oct 13, 2026)",
      org: "Joe Nyangon on X",
      tier: "secondary",
      url: "https://x.com/DrJoeNyangon/status/2110038189855420870",
      published: "2026-10-13",
      captured: "2026-10-20",
      note: "Text confirmed through X’s oEmbed endpoint. Role not stated on the post; used only in a media line.",
    },
    bisnow1014: {
      label: "“Regulators Reject Proposed Rules For Data Centers On Nation’s Largest Grid”",
      org: "Bisnow",
      tier: "secondary",
      url: "https://www.bisnow.com/news/national/data-center-power/federal-regulators-reject-power-cuts-to-data-centers-that-dont-bring-their-own",
      published: "2026-10-14",
      captured: "2026-10-20",
      note: "Read end to end. Carries NRDC’s emailed statement from Claire Lang-Ree of the Sustainable FERC Project.",
    },
    // --- 2026-10-20 eLibrary sweep ------------------------------------------------------------------
    misolars1002: {
      label: "FERC eLibrary document information, accession 20261002-5074 (MISO's Large Load Addition Resource Study filing)",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/docinfo?accession_number=20261002-5074",
      published: "2026-10-02",
      captured: "2026-10-20",
      note: "Read in an authenticated browser on Oct 20 (eLibrary is Cloudflare-gated to scripts). The description reads: Midcontinent Independent System Operator, Inc. submits tariff filing per 35.13(a)(2)(iii: 2026-10-02_Large Load Addition Resource Study (LARS) to be effective 12/2/2026 under ER27-25; Docket ER27-25, sub-docket 000. The filing's files are a transmittal letter, redline and clean tariff sheets, and testimony of Christina Drake; none was read.",
    },
    elibrary1020: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72 (-000 and -001), EL25-49-000 and -002, ER26-1479-002, AD26-7-000, ER26-3380-000, EL26-108-000, ER26-3515-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-10-20",
      undated: true,
      note: "Authenticated-browser route (tools/elibrary-sweep.js, every page of every sheet, cutoff Oct 8). Every row on every sheet was read. The six §206 sheets carry nothing substantive since Oct 8: a service-list update filed in all six on Oct 16, a Pennsylvania PUC service-list update and an out-of-time, document-less intervention by Advantage Capital Renewables (Oct 13) in EL26-67, and nothing in any -001 sub-docket (EL26-67-001 to EL26-72-001; EL26-68-001 has no rows at all, and -68 to -72 were read later the same day after a review pointed out they had been skipped). EL25-49 carries PJM's Oct 15 answer to the limited protests of its Aug 17 compliance filing. ER26-3380 and EL26-108 carry PJM's abeyance motion (docketed Oct 13), NOVEC's Oct 14 answer supporting it, FERC's Oct 16 answer-period notice and, in EL26-108, a dozen document-less interventions. ER26-3515 carries the Oct 9 order and no rehearing request as of Oct 20. AD26-7 has nothing new. Sheets read: EL26-67-000 to EL26-72-000, EL26-67-001 to EL26-72-001, EL25-49-000/-002, ER26-1479-002, AD26-7-000, ER26-3380-000, EL26-108-000 and ER26-3515-000.",
    },
    dukeorder1009: {
      label: "Order Accepting Proposed Tariff Revisions, Duke Energy Carolinas, LLC, ER26-2691-000 and -001 (197 FERC ¶ 61,020)",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-09",
      captured: "2026-10-20",
      note: "Accession 20261009-3054, with Commissioner Rosner's and Commissioner See's concurrences and Commissioner Chang's dissent. Downloaded from eLibrary as DOCX, committed in sources/originals/ and extracted to sources/text/abeyance/order-er26-2691-duke-nitsa.txt. Every quotation from it on this site is verified against that text.",
      text: "sources/text/abeyance/order-er26-2691-duke-nitsa.txt", // the one file a quote citing this source must come from
    },
    pjmabey1012: {
      label: "Motion for Abeyance of PJM Interconnection, L.L.C., ER26-3380-000 and EL26-108-000",
      org: "PJM Interconnection (filed at FERC, accession 20261013-5141)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-12",
      captured: "2026-10-20",
      note: "Four pages, first-party. Served Oct 12 (its certificate of service) and docketed Oct 13; the published date is the service date. Downloaded from eLibrary and committed as sources/text/abeyance/motion-er26-3380-pjm-abeyance.txt.",
    },
    fercnotice1016: {
      label: "Notice Establishing Answer Period, PJM Interconnection, L.L.C., ER26-3380-000 and EL26-108-000",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-16",
      captured: "2026-10-20",
      note: "Accession 20261016-3047, signed by Deputy Secretary Carlos D. Clay. Sets answers to PJM's Oct 13 abeyance motion due by 5:00 pm Eastern Time on Oct 21, 2026. Committed as sources/text/abeyance/notice-er26-3380-answer-period.txt.",
      text: "sources/text/abeyance/notice-er26-3380-answer-period.txt",
    },
    pjmans1014: {
      label: "Motion for Leave to Answer and Answer of PJM Interconnection, L.L.C., EL25-49-000 et al. and ER26-1479-000",
      org: "PJM Interconnection (filed at FERC, accession 20261015-5003)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-14",
      captured: "2026-10-20",
      note: "Answer to the Sep 8 limited protests of PJM's Aug 17 co-location compliance filing by Constellation, American Municipal Power, and Amtrak with industrial customer groups, with an affidavit of Christopher Pilong. Dated Oct 14 and docketed Oct 15; the published date is the signature date. Committed as sources/text/abeyance/answer-el25-49-pjm-limited-protests.txt. It is PJM's account of the protests; the protests themselves were not read.",
    },
    // --- 2026-10-30 sweep -------------------------------------------------------------------------
    // eLibrary read in an authenticated browser (cutoff Oct 20). New FERC documents and filings were
    // downloaded, committed in sources/originals/ and extracted to sources/text/abeyance/ before quoting.
    elibrary1030: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72 (-000 and -001), EL25-49-000 and -002, ER26-1479-002, AD26-7-000, ER26-3380-000 and -001, EL26-108-000, ER26-3515-000, ER27-25-000, ER26-3552-000, ER27-330",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-10-30",
      undated: true,
      note: "Authenticated-browser route (tools/elibrary-sweep.js, every page of every sheet, cutoff Oct 20). The six §206 sheets carry only the National Congress of American Indians' comments urging a moratorium on hyperscale data centers (accession 20261026-4001, filed in all six; not read) and an AEP service-list update; nothing in any -001 sub-docket (EL26-68-001 returns no rows, as before). No respondent has filed a show cause response or a §205 proposal in its show cause docket. EL25-49 shows two petitions for review in the U.S. Court of Appeals for the Third Circuit, by Vistra Corp. (Oct 22, accession 20261022-5214, Case No. 26-3635) and by Exelon Corp. et al. (Oct 27, accession 20261027-0003), each of the Dec 18, 2025, Feb 20, 2026, June 18, 2026 and Aug 20, 2026 orders; known from the docket-sheet descriptions only, the petitions were not read. ER26-3380-000 carries FERC's Oct 23 notice and no PJM refiling (that went to the new docket ER27-330); EL26-108 a Tesla, Sunrun and Renew Home protest (Oct 20, accession 20261020-5159, not read) and interventions. ER26-3380-001 holds seven rehearing or clarification requests of the Sep 29 order: American Municipal Power (clarification or rehearing, Oct 13, accession 20261013-5514), then on Oct 29 FirstEnergy (-5270), the Ohio Consumers' Counsel (-5263), the Joint Consumer Advocates (-5262), Constellation (-5261), Northern Virginia Electric Cooperative (-5264) and the Indicated PJM Transmission Owners (-5265); only the Joint Consumer Advocates' and the Indicated PJM Transmission Owners' were read. ER26-3515 has nothing since Oct 20. AD26-7 has nothing since Oct 20. ER27-25 (MISO LARS, comment date Oct 23) carries supporting comments from NIPSCO, Alliant and Consumers, the MISO Transmission Owners, the Mississippi PSC and others, Entergy and Cleco, DTE and the Arkansas PSC; protests or limited protests from Google (20261023-5177), the American Clean Power Association (-5176), SEIA and Advanced Energy United (-5181), Bloom Energy (-5195), the Iowa Office of Consumer Advocate and others (-5197), Clean Energy Advocates (-5163) and Southern Minnesota (-5191); and comments from the Organization of MISO States (-5193), the Data Center Coalition (-5183), Geronimo, Invenergy and Base Electron. None of the ER27-25 filings was read. ER26-3552 (MISO's zero-injection agreement filing) carries a FERC letter of Oct 9 (accession 20261009-3000) described as informing MISO that its Aug 18, 2026 filing is deficient; the letter was not read. A general search by applicant PJM for Oct 24 to 30 found only ER27-330-000 and its -001 errata.",
    },
    fercnotice1023: {
      label: "Notice Addressing Motion to Hold Proceeding in Abeyance, PJM Interconnection, L.L.C., ER26-3380-000 and EL26-108-000",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-23",
      captured: "2026-10-30",
      note: "Accession 20261023-3114, signed by Secretary Debbie-Anne A. Reese. Extends the EL26-108 initial briefs from Nov 13, 2026 to 5 pm on Jan 11, 2027 and the reply briefs from Dec 3, 2026 to 5 pm on Jan 26, 2027. It does not grant or deny PJM's abeyance motion. Downloaded from eLibrary as DOCX, committed in sources/originals/ and extracted to sources/text/abeyance/notice-er26-3380-abeyance.txt.",
      text: "sources/text/abeyance/notice-er26-3380-abeyance.txt",
    },
    pjmrbp1029: {
      label: "PJM Interconnection, L.L.C., Proposed Amendments to the Reliability Backstop Procurement, ER27-330-000 (transmittal letter)",
      org: "PJM Interconnection (filed at FERC, accession 20261029-5227)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-29",
      captured: "2026-10-30",
      note: "PJM's §205 refiling of the backstop, in a new docket. 66-page transmittal letter, first-party, read and committed as sources/text/abeyance/filing-er27-330-pjm-rbp-amendments.txt. An errata filing followed on Oct 30 in ER27-330-001 (accession 20261030-5172); it was not read.",
      text: "sources/text/abeyance/filing-er27-330-pjm-rbp-amendments.txt",
    },
    jcareh1029: {
      label: "Request for Rehearing of the Joint Consumer Advocates, ER26-3380-001",
      org: "Joint Consumer Advocates (filed at FERC, accession 20261029-5262)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-29",
      captured: "2026-10-30",
      note: "Thirty-five pages. Filed by the Delaware Division of the Public Advocate, the District of Columbia Office of the People's Counsel, the Citizens Utility Board of Illinois, the Illinois Attorney General, the Maryland Office of People's Counsel and the New Jersey Division of Rate Counsel. Read and committed as sources/text/abeyance/rehearing-er26-3380-joint-consumer-advocates.txt.",
      text: "sources/text/abeyance/rehearing-er26-3380-joint-consumer-advocates.txt",
    },
    toreh1029: {
      label: "Request for Rehearing of the Indicated PJM Transmission Owners, ER26-3380-001",
      org: "Indicated PJM Transmission Owners (filed at FERC, accession 20261029-5265)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-29",
      captured: "2026-10-30",
      note: "Ten pages. The FirstEnergy transmission companies and Duquesne Light Company, aimed at PJM's transmission owner Exit Amendment; the FirstEnergy companies file a separate request on other issues, which was not read. Read and committed as sources/text/abeyance/rehearing-er26-3380-indicated-pjm-tos.txt.",
      text: "sources/text/abeyance/rehearing-er26-3380-indicated-pjm-tos.txt",
    },
    pjmmc1028: {
      label: "Members Committee agenda, Oct 28, 2026 (as of Oct 28)",
      org: "PJM Interconnection",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261028/20261028-agenda.pdf",
      published: "2026-10-28",
      captured: "2026-10-30",
      note: "First-party agenda, committed as sources/originals/pjm-20261028-mc-agenda.pdf. It carries no large-load, show cause or governance item and no vote beyond the consent agenda; the afternoon has a Board discussion with stakeholders on short-term priorities. Its future-meetings table lists a special Members Committee on Nov 5 and the next regular meeting on Nov 18.",
    },
    pjmmc1105: {
      label: "Special Members Committee agenda, Nov 5, 2026 (as of Oct 29)",
      org: "PJM Interconnection",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261105-special/agenda.pdf",
      published: "2026-10-29",
      captured: "2026-10-30",
      note: "First-party agenda, committed as sources/originals/pjm-20261105-special-mc-agenda.pdf. One item: PJM's notice of consultation under Tariff section 9.2(b) and with the transmission owners under CTOA section 7.5.1(ii) on tariff changes for the large-load show cause order. Snippet in sources/news-evidence.json.",
    },
    pjmil1029: {
      label: "“PJM Files Amended Reliability Backstop Proposal”",
      org: "PJM Inside Lines",
      tier: "secondary",
      url: "https://insidelines.pjm.com/pjm-files-amended-reliability-backstop-proposal/",
      published: "2026-10-29",
      captured: "2026-10-30",
      note: "PJM's own account of the ER27-330 filing: bid window March 1 to 28, 2027, results May 10, a shortfall of about 6,800 MW to be recalculated, and the amended proposal reviewed at the Oct 22 special Members Committee. PJM posted the same opening sentence on X. Snippet in sources/news-evidence.json.",
    },
    appa1028: {
      label: "“CAISO Board Advances New Procedures for Connecting Large Loads”",
      org: "American Public Power Association (Public Power Daily)",
      short: "APPA",
      tier: "secondary",
      url: "https://www.publicpower.org/periodical/article/caiso-board-advances-new-procedures-connecting-large-loads",
      published: "2026-10-28",
      captured: "2026-10-30",
      note: "Read end to end. Reports the CAISO Board of Governors' Oct 28 action on the Large Loads proposal and CAISO's plan to file at FERC by Nov 16, quoting CAISO's statement and President and CEO Elliot Mainzer. The Board resolution and vote count were not read. Snippet in sources/news-evidence.json.",
    },
    udive1026: {
      label: "“Clean energy groups, states oppose MISO’s large load-generation study plan”",
      org: "Utility Dive",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/miso-large-load-lars-ferc-google-oms/849887/",
      published: "2026-10-26",
      captured: "2026-10-30",
      note: "Read end to end. Covers the Oct 23 comments on MISO's LARS filing (ER27-25) and quotes the filings of the Organization of MISO States, Google and the Data Center Coalition; the filings themselves were not read. Snippets in sources/news-evidence.json.",
    },
    // --- 2026-11-02 sweep -------------------------------------------------------------------------
    // eLibrary read again in an authenticated browser (cutoff Oct 29), plus web, X and first-party PDFs
    // reaching back to Oct 19 for anything the Oct 30 sweep did not place.
    elibrary1102: {
      label: "FERC eLibrary docket sheets: EL26-67 to EL26-72 (-000 and -001), EL25-49-000, AD26-7-000, ER26-3380-000 and -001, EL26-108-000, ER26-3515-000, ER27-25-000, ER26-3552-000, ER27-330-000",
      org: "FERC eLibrary",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      captured: "2026-11-02",
      undated: true,
      note: "Authenticated-browser route (the tools/elibrary-sweep.js extractor, every page of every sheet, rows counted against eLibrary's own Records Found; cutoff Oct 29). Nothing filed on or after Oct 29 on the six §206 sheets (174, 151, 104, 173, 115 and 110 rows), their -001 sub-dockets (10, 0, 3, 4, 3 and 4 rows), EL25-49-000 (303), AD26-7-000 (150), ER26-3380-000 (155), EL26-108-000 (40), ER26-3515-000 (162), ER27-25-000 (72) or ER26-3552-000 (53). ER26-3380-001 holds the six Oct 29 rehearing requests already recorded. ER27-330-000 adds six doc-less interventions on Oct 30 (Public Citizen, the PJM Independent Market Monitor, the PJM Industrial Customer Coalition, Southern Maryland Electric Cooperative, SEIA and the New Jersey Board of Public Utilities) and FERC's Nov 2 combined notice of filings (20261102-3050). EL25-49-002 and the general search by applicant were not run this sweep.",
    },
    cnf1102: {
      label: "Combined Notice of Filings #1, November 2, 2026",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-11-02",
      captured: "2026-11-02",
      note: "Accession 20261102-3050. Lists PJM's ER27-330-000 refiling (filed Oct 29, 20261029-5227) and its ER27-330-001 errata (filed Oct 30, 20261030-5172) with a comment date of 5 pm ET Nov 30, 2026 for both. Downloaded from eLibrary as DOCX, committed in sources/originals/ and extracted to sources/text/abeyance/notice-cnf-20261102.txt.",
      text: "sources/text/abeyance/notice-cnf-20261102.txt",
    },
    cebadcc1002: {
      label: "Letter to the PJM Board of Managers on PJM's large-load show cause response",
      org: "Corporate Energy Buyers Association and Data Center Coalition (posted by PJM)",
      short: "CEBA and DCC",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/who-we-are/public-disclosures/2026/20261005-ceba-dcc-letter-to-pjm-board-re-ll-show-cause-response.pdf",
      published: "2026-10-02",
      captured: "2026-11-02",
      note: "Dated Oct 2, 2026 and posted in PJM's public disclosures under an Oct 5 file name. Signed by John Miller (CEBA) and Morgan A. Sipple (DCC), addressed to Board Chair Paula Conboy and CEO David Mills. Read end to end; committed as sources/originals/pjm-20261005-ceba-dcc-letter-to-pjm-board.pdf. Missed by the Oct 8 to Oct 30 sweeps; first seen this sweep. Snippet in sources/news-evidence.json.",
    },
    pjmceo1105: {
      label: "Letter from PJM's President and CEO to CEBA, DCC, ACP and ITI on the large-load show cause response",
      org: "PJM Interconnection (posted by PJM)",
      short: "PJM CEO letter",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/who-we-are/public-disclosures/2026/20261106-pjm-board-response-to-ceba-acpa-dcc-and-iti-concerning-large-load-show-cause-issues.pdf",
      published: "2026-11-05",
      captured: "2026-11-11",
      note: "Dated Nov 5, 2026 and posted in PJM's public disclosures under a Nov 6 file name. One page, signed by David E. Mills, President and CEO, and copied to the PJM Board of Managers; it replies in one letter to CEBA, the Data Center Coalition, the American Clean Power Association and ITI. PJM calls them \u201cseparate correspondences\u201d without saying how many; CEBA and the Data Center Coalition signed one joint letter on Oct 2 (cebadcc1002), so the four addressees are not four letters. The file's Word metadata carries a stale Microsoft sensitivity label reading \u201cConfidential - PJM Personnel Only\u201d whose set date is Nov 13, 2025, a year before this letter; PJM published the file itself on its public Board Communications page. Read end to end; committed as sources/originals/pjm-20261106-pjm-ceo-response-to-ceba-dcc-acp-iti.pdf. Snippet in sources/news-evidence.json.",
    },
    itipjm1105: {
      label: "Letter to the PJM Board of Managers on large-load integration reforms",
      org: "Information Technology Industry Council (posted by PJM)",
      short: "ITI",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/who-we-are/public-disclosures/2026/20261106-information-technology-industry-council-letter-to-the-pjm-board-regarding-large-load.pdf",
      published: "2026-11-05",
      captured: "2026-11-11",
      note: "Seven pages dated Nov 5, 2026, posted under a Nov 6 file name. Signed by Jason Oxman, President and CEO of ITI, addressed to Board Chair Paula Conboy, CEO David Mills and the Board of Managers. Two pages of principles and a five-page attachment of recommendations. Read end to end; committed as sources/originals/pjm-20261106-iti-letter-to-pjm-board.pdf. Snippet in sources/news-evidence.json.",
    },
    pjmreg1028: {
      label: "MC Legal Report: Summary of Significant Filings, Legal Activity and Commission and Court Orders (Sep 14 to Oct 16, 2026)",
      org: "PJM Interconnection (Members Committee, Oct 28, 2026)",
      tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261028/20261028-item-05c---pjm-regulatory-report.pdf",
      published: "2026-10-28",
      captured: "2026-11-02",
      note: "First-party, read end to end; committed as sources/originals/pjm-20261028-mc-regulatory-report.pdf. Records two DOE Federal Power Act §202(c) emergency orders, No. 202-26-45 (Sep 17, 2026, expiring Sep 18) and No. 202-26-50 (issued Oct 12, effective Oct 13 to Oct 16), each authorizing PJM to direct backup generation at large loads to run as a last resort before or during an Energy Emergency Alert 3. Also restates the ER26-3515 compliance deadline as Nov 8, 2026, which falls on a Sunday.",
    },
    ad268notice1015: {
      label: "Third Supplemental Notice of Commissioner-Led Technical Conference, Reliability Technical Conference, AD26-8-000",
      org: "FERC",
      tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-15",
      captured: "2026-11-02",
      note: "Accession 20261015-3040, signed by Deputy Secretary Carlos D. Clay. Sets the annual Commissioner-led Reliability Technical Conference for Oct 21, 2026, 10 a.m. to 2:40 p.m., with Panel 1 on the operational challenges of integrating large loads (NERC, Emerald AI, Salt River Project for APPA/LPPC, Dominion, AEP for EEI, ESPX Global, PJM) and Panel 2 on Western drought. Lists pending proceedings where discussion of the merits will be curtailed, among them all six §206 show cause dockets, ER26-3515, ER26-3380, EL25-49-003 and ER27-25. Downloaded as DOCX, committed in sources/originals/ and extracted to sources/text/abeyance/notice-ad26-8-third-supplemental.txt.",
      text: "sources/text/abeyance/notice-ad26-8-third-supplemental.txt",
    },
    pjmpilong1021: {
      label: "Reliability Technical Conference Comments from PJM Interconnection, L.L.C., AD26-8-000",
      org: "PJM Interconnection (Christopher Pilong, filed at FERC, accession 20261021-4003)",
      short: "PJM (Pilong)",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-10-21",
      captured: "2026-11-02",
      note: "Written statement of PJM's Senior Director of Operations Planning for Panel 1. Read end to end; committed in sources/originals/ and extracted to sources/text/abeyance/statement-ad26-8-pjm-pilong.txt. The conference transcript and webcast were not reviewed, so nothing said from the dais is on this site.",
      text: "sources/text/abeyance/statement-ad26-8-pjm-pilong.txt",
    },
    bisnow1021: {
      label: "“Trump: Data Centers ‘Mandated’ To Supply Own Electricity, Should Pay ‘Dividend’ To Communities”",
      org: "Bisnow",
      tier: "secondary",
      url: "https://www.bisnow.com/news/national/data-center-community-relations/trump-data-centers-mandated-to-supply-own-electricity-should-pay-dividend-to-communities",
      published: "2026-10-21",
      captured: "2026-11-02",
      note: "Read end to end. Quotes the President's Oct 21 Truth Social post at length. The same quotation appears in posts by the Wall Street Journal and Kalshi on X the same day; the Truth Social post itself was not opened. The post names no FERC docket or RTO. Snippet in sources/news-evidence.json.",
    },
    vanhollenx1021: {
      label: "Sen. Chris Van Hollen on X, Oct 21, 2026",
      org: "X (@ChrisVanHollen)",
      short: "Van Hollen on X",
      tier: "secondary",
      url: "https://x.com/ChrisVanHollen/status/2112897141727232399",
      published: "2026-10-21",
      captured: "2026-11-02",
      note: "Opened in a logged-in browser; timestamp 2026-10-21 13:21 UTC. The post quotes no other post and names no docket. Text in sources/news-evidence.json.",
    },
    udive1103: {
      label: "\u201cPJM\u2019s revised data center backstop procurement plan reduces utility risks: ICF\u201d",
      org: "Utility Dive (Ethan Howland)",
      tier: "secondary",
      url: "https://www.utilitydive.com/news/pjm-revised-data-center-backstop-procurement-ferc/873551/",
      published: "2026-11-03",
      captured: "2026-11-12",
      note: "Read end to end; published Nov 3 and updated Nov 4. Reports PJM's Oct 29 backstop refiling (a March 1, 2027 start) and quotes Maria Scheller, vice president of energy and planning at ICF International, from an email to the outlet. The phrase \u201ccarefully tailored\u201d is the reporter\u2019s description of PJM\u2019s filing and is not used as a quote here. Snippets in sources/news-evidence.json.",
    },
    latitude1104: {
      label: "\u201cVoters just proved how much they hate data centers\u201d",
      org: "Latitude Media (Jeff Young)",
      tier: "secondary",
      url: "https://www.latitudemedia.com/news/voters-just-proved-how-much-they-hate-data-centers/",
      published: "2026-11-04",
      captured: "2026-11-12",
      note: "Read end to end. Post-election piece on the Nov 3 midterm results; quotes Nick Zenkin, director of research at Latitude Intelligence. It names no FERC or PJM proceeding, so it is context for the cost-allocation argument and not a statement about any docket. Snippet in sources/news-evidence.json.",
    },
    latitude1111: {
      label: "\u201cWhat the midterms mean for data center developers in PJM\u201d",
      org: "Latitude Media (Maeve Allsup)",
      tier: "secondary",
      url: "https://www.latitudemedia.com/news/what-the-midterms-mean-for-data-center-developers-in-pjm/",
      published: "2026-11-11",
      captured: "2026-11-12",
      note: "Read end to end. Quotes Brent Nelson and Robert LaFaso of Ascend Analytics on FERC's Oct 9 ruling in ER26-3515 and the state-led curtailment path that followed it. The sentences about the ruling and the state-led approach belong to the reporter, and the analysts did not make them. Snippets in sources/news-evidence.json.",
    },
    // --- 2026-11-09 sweep -------------------------------------------------------------------------
    elibrary1110: {
      label: "FERC eLibrary docket sheets checked Nov 10", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL26-67&sub_docket=000",
      undated: true, captured: "2026-11-10", note: "Nov 9 to Nov 10 inclusive: all rows checked on the six main show cause sheets (177, 152, 105, 174, 116 and 111 records in docket order). Rep. Victoria Spartz’s letter appeared in PJM’s docket; no new respondent answer was indexed in this window. This check covers these sheets only.",
    },
    elibrary1109: {
      label: "eLibrary docket sheets and general search, read Nov 9, 2026",
      org: "FERC eLibrary (read in an authenticated browser)",
      short: "eLibrary, Nov 9",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search",
      published: "2026-11-09",
      captured: "2026-11-09",
      note: "Every row filed from Oct 29 forward on EL26-67-000 to EL26-72-000, EL25-49-000 and -002, AD26-7-000, AD26-8-000, ER26-3380-001, EL26-108-000, ER27-330-000, ER26-3515-000 and -001 and ER27-25-000, plus a general full-text search for \"large load\" filed Nov 1 to Nov 9. The six §206 sheets carry only service-list updates. Filings dated Nov 9 may not be indexed yet.",
    },
    misolars1109: {
      label: "MISO answer on LARS, ER27-25-000", short: "MISO answer", org: "MISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261109-5205", published: "2026-11-09", captured: "2026-11-10",
      text: "sources/text/abeyance/answer-er27-25-miso.txt", note: "MISO's 30-page motion for leave to answer and answer, p. 3 and p. 29.",
    },
    pjmrbp1109: {
      label: "PJM backstop §205 refiling, ER27-454-000", short: "PJM backstop refiling", org: "PJM", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261109-5216", published: "2026-11-09", captured: "2026-11-10",
      text: "sources/text/abeyance/refiling-er27-454-pjm-backstop.txt",
      note: "Transmittal letter, p. 2: corrects the eTariff filing code; PJM calls the proposal substantively identical to its Oct 29 filing.",
    },
    pjmll1109: {
      label: "PJM compliance filing, 20261109-5217", short: "PJM compliance filing", org: "PJM", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261109-5217", published: "2026-11-09", captured: "2026-11-10",
      text: "sources/text/abeyance/compliance-er26-3515-pjm.txt",
      note: "Read against the original; FERC eLibrary accession 20261109-5217.",
    },
    ohll1109: {
      label: "Ohio request for rehearing, 20261109-5209", short: "Ohio request for rehearing", org: "Office of the Ohio Consumers’ Counsel", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261109-5209", published: "2026-11-09", captured: "2026-11-10",
      text: "sources/text/abeyance/rehearing-er26-3515-ohio.txt",
      note: "Read against the original; FERC eLibrary accession 20261109-5209.",
    },
    spartz1110: {
      label: "Rep. Victoria Spartz, letter filed in EL26-67-000", short: "Spartz letter", org: "Rep. Victoria Spartz", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261110-4002", published: "2026-11-05", captured: "2026-11-10",
      text: "sources/text/abeyance/comments-el26-67-spartz.txt", note: "Letter dated Nov 5; entered on the PJM docket Nov 10.",
    },
    spp1110: {
      label: "SPP amendment in ER27-432-001", short: "SPP amendment", org: "Southwest Power Pool", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261110-5175", published: "2026-11-10", captured: "2026-11-10",
      text: "sources/text/abeyance/amendment-er27-432-spp-chills.txt", note: "Amends SPP’s Nov 6 filing in ER27-432-000.",
    },
    opsirbp0821: {
      label: "OPSI comments on the original PJM backstop", short: "OPSI, Aug 21", org: "Organization of PJM States, Inc.", tier: "secondary",
      url: "https://opsi.us/wp-content/uploads/2026/08/OPSI-ER26-3380-000-RBP-Comments.pdf#page=1", published: "2026-08-21", captured: "2026-11-10",
      note: "Page 1, footnote 2 identifies each member commission supporting the comments and West Virginia’s non-support.",
    },
    opsiiras0903: {
      label: "OPSI comments on PJM’s original IRAS plan", short: "OPSI, Sept 3", org: "Organization of PJM States, Inc.", tier: "secondary",
      url: "https://opsi.us/wp-content/uploads/2026/09/ER26-3515-000-IRAS-Comments.pdf#page=1", published: "2026-09-03", captured: "2026-11-10",
      note: "Page 1, footnote 2 lists eleven supporting commissions and the three abstentions.",
    },
    cnf1110: {
      label: "FERC combined notice, 20261110-3030", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261110-3030", published: "2026-11-10", captured: "2026-11-10",
      text: "sources/text/abeyance/notice-er26-3515-1110.txt",
      note: "Read against the original; FERC eLibrary accession 20261110-3030.",
    },
    // --- 2026-11-15 sweep -------------------------------------------------------------------------
    elibrary1115: {
      label: "FERC eLibrary docket sheets and general search, read Nov 15", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL26-71&sub_docket=000",
      undated: true, captured: "2026-11-15", note: "Nov 9 to Nov 15: all rows checked on 31 sheets, including the six main show cause sheets (177, 153, 105, 174, 117 and 111 records in docket order). New on the main sheets: Valley Electric’s motion in CAISO’s docket and a service-list update in SPP’s. A full-text search for large-load filings from Nov 10 on found ISO-NE’s ER27-484-000 and no other section 205 large-load tariff filing by a respondent. FERC indexes weekend filings on Monday, so nothing filed after Friday, Nov 13 can appear.",
    },
    isone1113: {
      label: "ISO-NE, NEPOOL and the transmission owners, large-load tariff revisions in ER27-484-000", short: "ISO-NE filing", org: "ISO New England", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261113-5007", published: "2026-11-13", captured: "2026-11-15",
      text: "sources/text/abeyance/filing-er27-484-isone-large-loads.txt", note: "Transmittal letter read in full; FERC eLibrary accession 20261113-5007. The testimony, affidavit and tariff sheets filed with it are on the eLibrary file list and are not committed here.",
    },
    pjm1116: {
      label: "PJM, large load additions and co-location tariff revisions in ER27-531-000", short: "PJM filing", org: "PJM Interconnection", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5340", published: "2026-11-16", captured: "2026-11-17",
      text: "sources/text/abeyance/filing-er27-531-pjm-large-loads.txt", note: "Transmittal letter read in full; FERC eLibrary accession 20261116-5340. Attachments are on the eLibrary file list and are not committed here.",
    },
    miso1116: {
      label: "MISO and the MISO Transmission Owners, large load tariff revisions in ER27-526-000", short: "MISO filing", org: "MISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5323", published: "2026-11-16", captured: "2026-11-17",
      text: "sources/text/abeyance/filing-er27-526-miso-large-loads.txt", note: "Transmittal letter read in full; FERC eLibrary accession 20261116-5323. Attachments are on the eLibrary file list and are not committed here.",
    },
    caiso1116: {
      label: "CAISO, large load tariff revisions in ER27-506-000", short: "CAISO filing", org: "California ISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5179", published: "2026-11-16", captured: "2026-11-17",
      text: "sources/text/abeyance/filing-er27-506-caiso-large-loads.txt", note: "Transmittal letter read in full; FERC eLibrary accession 20261116-5179. Attachments are on the eLibrary file list and are not committed here.",
    },
    nyiso1116: {
      label: "NYISO, large load integration tariff revisions in ER27-517-000", short: "NYISO filing", org: "New York ISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5282", published: "2026-11-16", captured: "2026-11-17",
      text: "sources/text/abeyance/filing-er27-517-nyiso-large-loads.txt", note: "Transmittal letter read in full; FERC eLibrary accession 20261116-5282. Attachments are on the eLibrary file list and are not committed here.",
    },
    pjmtos1116: {
      label: "PJM Transmission Owners, tariff revisions for service to co-located and large loads in ER27-520-000", short: "PJM TOs filing", org: "PJM Transmission Owners", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5300", published: "2026-11-16", captured: "2026-11-17",
      text: "sources/text/abeyance/filing-er27-520-pjm-tos-large-loads.txt", note: "FERC eLibrary accession 20261116-5300, filed in the name of PECO Energy Company. Read from PJM’s posted copy of the full submission (336 pages). Transmittal letter read in full, with the cited pro forma agreement pages.",
    },
    elibrary1117: {
      label: "FERC eLibrary docket sheet, ER27-520-000", short: "ER27-520 docket sheet", org: "FERC", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-520&sub_docket=000", undated: true, captured: "2026-11-17",
      note: "Four rows on Nov 17: FERC’s combined notice of Nov 16 (20261116-3055, comments due Dec 7), the filing (20261116-5300), and interventions by the Maryland Office of People’s Counsel and the PJM Power Providers Group on Nov 17.",
    },
    esearch1117: {
      label: "FERC eLibrary general search, filed Nov 16 to Nov 17, 2026", short: "eLibrary search Nov 17", org: "FERC", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/search", undated: true, captured: "2026-11-17",
      note: "Full-text search for “large load” (32 results) and for “show cause” or the show cause docket numbers (45 results). It found the Nov 16 section 205 filings of PJM (ER27-531, ER27-522), MISO (ER27-526, ER27-527), CAISO (ER27-506, refiled as ER27-532), NYISO (ER27-517), the New York Transmission Owners (ER27-529), LS Power Grid New York (ER27-518) and fifteen California transmission owners. The transmittal letters of PJM, MISO, CAISO and NYISO were downloaded and read; the rest are known from their eLibrary descriptions. Comment dates were not read.",
    },
    epsa1113: {
      label: "EPSA answer supporting ISO-NE’s comment period, ER27-484-000", short: "EPSA answer", org: "Electric Power Supply Association", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261113-5086", published: "2026-11-13", captured: "2026-11-15",
      text: "sources/text/abeyance/answer-er27-484-epsa-comment-period.txt", note: "Read against the original; FERC eLibrary accession 20261113-5086.",
    },
    cnf1116: {
      label: "FERC combined notice #1, 20261116-3055", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-3055", published: "2026-11-16", captured: "2026-11-17",
      note: "Read against the original. It lists ER27-506 (CAISO), ER27-517 (NYISO), ER27-518 (LS Power Grid New York), ER27-520 (PJM Transmission Owners) and the California transmission owners’ filings through ER27-515, each with a comment date of 5 p.m. Eastern on Dec 7, 2026. PJM’s ER27-531 and ER27-522 and MISO’s ER27-526 and ER27-527 are not in it. Page text in sources/filings/text/20261116-3055_001.txt.",
    },
    cnf1113: {
      label: "FERC combined notice #2, 20261113-3088", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261113-3088", published: "2026-11-13", captured: "2026-11-15",
      note: "Read against the original. It lists ER27-484-000 with a comment date of 5 p.m. Eastern on Dec 4, 2026. The notice is not committed here.",
    },
    vea1113: {
      label: "Valley Electric Association, motion to rescind in EL26-71-000", short: "Valley Electric motion", org: "Valley Electric Association", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261113-5103", published: "2026-11-13", captured: "2026-11-15",
      text: "sources/text/abeyance/motion-el26-71-valley-electric-rescind.txt", note: "Read against the original; FERC eLibrary accession 20261113-5103.",
    },
    pjmwd1112: {
      label: "PJM motion to withdraw its Oct 29 backstop filing, ER27-330", short: "PJM withdrawal", org: "PJM Interconnection", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261112-5227", published: "2026-11-12", captured: "2026-11-15",
      text: "sources/text/abeyance/motion-er27-330-pjm-withdraw.txt", note: "Read against the original; FERC eLibrary accession 20261112-5227, indexed on the ER27-330-001 sheet.",
    },
    fercnotice1113: {
      label: "FERC notice establishing comment period, EL27-11-000", short: "FERC notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261113-3006", published: "2026-11-13", captured: "2026-11-15",
      text: "sources/text/abeyance/notice-el27-11-comment-period.txt", note: "Read against the original; FERC eLibrary accession 20261113-3006.",
    },
    exelonans1109: {
      label: "Exelon answer to PJM’s request for more time, EL27-11-000", short: "Exelon answer", org: "Exelon Corporation", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261109-5139", published: "2026-11-09", captured: "2026-11-15",
      text: "sources/text/abeyance/answer-el27-11-exelon-extension.txt", note: "Read against the original; FERC eLibrary accession 20261109-5139.",
    },
    misoca1112: {
      label: "MISO consumer advocates, answer in ER27-25-000", short: "Consumer advocates", org: "Citizens Utility Board of Michigan and five other consumer advocates", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261112-5134", published: "2026-11-12", captured: "2026-11-15",
      text: "sources/text/abeyance/answer-er27-25-consumer-advocates.txt", note: "Read against the original; FERC eLibrary accession 20261112-5134. The six signers are listed on page 1.",
    },
    pjmicc1109: {
      label: "PJM Industrial Customer Coalition and Steel Producers, request for clarification or rehearing, ER26-3515-001", short: "PJMICC request", org: "PJM Industrial Customer Coalition and Steel Producers", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261109-5238", published: "2026-11-09", captured: "2026-11-15",
      text: "sources/text/abeyance/request-er26-3515-pjmicc-clarification.txt", note: "Read against the original; FERC eLibrary accession 20261109-5238.",
    },
    pjmmatrix1029: {
      label: "PJM’s Response Matrix to the Large Load Show Cause Order Opportunities", short: "PJM matrix", org: "PJM Interconnection", tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261105-special/item-01---2-large-load-compliance-matrix.pdf",
      published: "2026-10-29", captured: "2026-11-15",
      note: "Posted for the Nov 5 special Members Committee and dated Oct 29; 12 pages. Page 1 says when PJM expects to file and that the number and structure of the filings may change. Text in sources/news-evidence.json.",
    },
    spp1118: {
      label: "SPP, High Impact Large Load transmission service revisions in ER27-559-000", short: "SPP filing", org: "Southwest Power Pool", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261118-5252", published: "2026-11-18", captured: "2026-11-21",
      note: "Transmittal letter read in full (26 pages); FERC eLibrary accession 20261118-5252. Page text in sources/filings/text/20261118-5252_001.txt; the tariff sheets are on the eLibrary file list.",
    },
    spp1119lshl: {
      label: "SPP, Load Safe Harbor Limit revisions in ER27-577-000", short: "SPP filing", org: "Southwest Power Pool", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261119-5227", published: "2026-11-19", captured: "2026-11-21",
      note: "Transmittal letter read in full (24 pages) with two affidavits; FERC eLibrary accession 20261119-5227. Page text in sources/filings/text/20261119-5227_001.txt.",
    },
    spp1119pals: {
      label: "SPP, Price Adaptive Load Service revisions in ER27-578-000", short: "SPP filing", org: "Southwest Power Pool", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261119-5243", published: "2026-11-19", captured: "2026-11-21",
      note: "Transmittal letter read in full (44 pages); FERC eLibrary accession 20261119-5243. Page text in sources/filings/text/20261119-5243_001.txt.",
    },
    cnf1118: {
      label: "FERC combined notice #1, 20261118-3090", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261118-3090", published: "2026-11-18", captured: "2026-11-21",
      note: "Read against the original. Comment dates, 5 p.m. Eastern: PJM ER27-531 Jan 15, 2027 and ER27-522 Dec 7; MISO ER27-526 Dec 16 and ER27-527 Dec 7; CAISO ER27-506-001 Dec 9 and ER27-532 Dec 16; New York Transmission Owners ER27-529 Dec 7; California transmission owners Dec 7 or Dec 16 by docket.",
    },
    cnf1119: {
      label: "FERC combined notice #1, 20261119-3138", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261119-3138", published: "2026-11-19", captured: "2026-11-21",
      note: "Read against the original. Comments on SPP’s ER27-559 are due Dec 9 and on ER27-577 Dec 10, 5 p.m. Eastern.",
    },
    cnf1120: {
      label: "FERC combined notice #1, 20261120-3078", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-3078", published: "2026-11-20", captured: "2026-11-21",
      note: "Read against the original. Comments on SPP’s ER27-578 are due Dec 10, 5 p.m. Eastern.",
    },
    errata1118: {
      label: "FERC errata notices extending comment periods, 20261118-3050 and 20261118-3051", short: "FERC errata notices", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261118-3050", published: "2026-11-18", captured: "2026-11-21",
      note: "Read against the originals. The Nov 16 combined notice’s Dec 7 date is corrected to Dec 14 for NYISO’s ER27-517 (20261118-3050) and to Jan 15, 2027 for the PJM Transmission Owners’ ER27-520 (20261118-3051).",
    },
    ceg1119: {
      label: "Constellation, expedited motion for a nine-day extension, ER27-513, ER27-508 and ER27-521", short: "Constellation motion", org: "Constellation Energy Generation", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261119-5279", published: "2026-11-19", captured: "2026-11-21",
      note: "Read against the original; FERC eLibrary accession 20261119-5279. Asks to move the Dec 7 comment date on the PG&E, SCE and SDG&E filings by nine days.",
    },
    cocext1118: {
      label: "Community Organizations and Clean Energy Advocates, motion for a 30-day extension, ER27-526", short: "Community and clean energy motion", org: "Sierra Club and others", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261118-5011", published: "2026-11-18", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261118-5011, dated Nov 17 and docketed Nov 18. Community Collaboration on Climate Change, the Michigan Environmental Justice Coalition, the Midwest Tribal Energy Resources Association, Sierra Club, the Natural Resources Defense Council, the Sustainable FERC Project, Fresh Energy and the Clean Grid Alliance ask to move the Dec 16 comment date on MISO’s filing to Jan 15, 2027, with a ruling by Nov 23.",
    },
    ext1125: {
      label: "FERC notice granting extension of time, 20261125-3002", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261125-3002", published: "2026-11-25", captured: "2026-11-28",
      note: "Read against the original. On Constellation’s Nov 19 motion, the deadline for interventions, protests and comments on SCE’s ER27-508, PG&E’s ER27-513 and SDG&E’s ER27-521 moves from Dec 7 to Dec 16, 2026. The notice recites that CAISO’s ER27-532 has a Dec 16 comment deadline.",
    },
    isoneden1201: {
      label: "FERC notice denying extension of time, 20261201-3099", short: "FERC notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3099", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. Denies the Public Interest Organizations’ Nov 24 motion to move comments on ISO-NE’s ER27-484 to Jan 14, 2027; the deadline remains 5 p.m. Eastern on Dec 4, 2026.",
    },
    misoext1201: {
      label: "FERC notice granting extension of time, 20261201-3081", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3081", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. Grants MISO’s Nov 24 motion: comments on GRITS (ER27-527) are due Jan 15, 2027, not Dec 7.",
    },
    sppext1201: {
      label: "FERC notice of extension of time, 20261201-3092", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3092", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. On the Clean Energy Advocates’ request for Jan 15 and the Data Center Coalition’s for Dec 21, extends comments on SPP’s ER27-559 to Jan 5, 2027.",
    },
    sppext577: {
      label: "FERC notice of extension of time, 20261201-3093", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3093", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. On the same two requests, extends comments on SPP’s ER27-577 from Dec 10 to Jan 5, 2027.",
    },
    sppext578: {
      label: "FERC notice of extension of time, 20261201-3095", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3095", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. On the same two requests, extends comments on SPP’s ER27-578 from Dec 10 to Jan 5, 2027.",
    },
    vearesc1201: {
      label: "FERC order granting rescission request, 197 FERC ¶ 61,151", short: "FERC rescission order", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3037", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. Grants Valley Electric Association’s Nov 13 motion and rescinds the CAISO show cause order (EL26-71-000) as to it.",
    },
    shorten1202: {
      label: "FERC notice shortening answer period, 20261202-3080", short: "FERC notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261202-3080", published: "2026-12-02", captured: "2026-12-03",
      note: "Read against the original. Answers to SCE, PG&E and SDG&E’s Dec 1 motion in the eight smaller California transmission owners’ dockets are due by 5 p.m. on Dec 3.",
    },
    nyisoext1202: {
      label: "NYISO, motion for extension of time, ER27-529-000", short: "NYISO motion", org: "New York Independent System Operator", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261202-5209", published: "2026-12-02", captured: "2026-12-03",
      note: "Read against the original. Asks FERC to move comments on the New York Transmission Owners’ ER27-529 from Dec 7 to Dec 18 and to act by Dec 7. NYISO says the New York Transmission Owners do not oppose.",
    },
    scemot1201: {
      label: "Expedited motion of SCE, PG&E and SDG&E for extension of time, 20261201-5278", short: "California utilities’ motion", org: "Southern California Edison, Pacific Gas & Electric and San Diego Gas & Electric", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-5278", published: "2026-12-01", captured: "2026-12-03",
      note: "Read. Asks FERC to move comments in eight smaller California transmission owners’ dockets from Dec 7 to Dec 16 and to rule by Dec 3. A Dec 2 notice set answers to the motion for Dec 3.",
    },
    irrdef1201: {
      label: "FERC deficiency letter to MISO on large-load interconnection reliability requirements, ER26-3650-000", short: "FERC deficiency letter", org: "FERC, Office of Energy Market Regulation", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261201-3053", published: "2026-12-01", captured: "2026-12-03",
      note: "Read against the original. Asks MISO to explain its Aug 28 reliability requirements for loads of 50 MW or more, starting with how it will decide whether entities “coordinate” a load’s profile. MISO has 45 days to answer.",
    },
    misoext1124: {
      label: "MISO, motion for extension of time to submit comments, ER27-527-000", short: "MISO motion", org: "Midcontinent Independent System Operator", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5163", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261124-5163. MISO asks to move the comment date on its own GRITS filing from Dec 7, 2026 to Jan 15, 2027, 60 days from filing.",
    },
    epsa1124: {
      label: "EPSA answer supporting MISO’s extended comment period, ER27-527-000", short: "EPSA answer", org: "Electric Power Supply Association", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5245", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261124-5245. Supports Jan 15, 2027 and asks FERC to act by Nov 30.",
    },
    ceaext1124: {
      label: "Clean Energy Advocates, motions for extension of time, EL26-68-000 and ER27-559, ER27-577 and ER27-578", short: "Clean Energy Advocates motions", org: "Natural Resources Defense Council and others", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5265", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the originals: 20261124-5265 (EL26-68), 20261124-5243 (ER27-559), 20261124-5216 (ER27-577) and 20261124-5231 (ER27-578). The Natural Resources Defense Council, Sustainable FERC Project, Advanced Power Alliance, Earthjustice and Sierra Club ask for Jan 15, 2027 and a ruling by Dec 4. Footnote 3 of the EL26-68 motion cites SPP’s Nov 20 response to the show cause order and says notice and a copy went to the parties that day. Span in sources/news-evidence.json.",
    },
    pioext1124: {
      label: "Public Interest Organizations, motion for a 40-day extension, ER27-484", short: "Public Interest Organizations motion", org: "Conservation Law Foundation, Earthjustice and Environmental Defense Fund", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5062", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261124-5062, dated Nov 23 and docketed Nov 24. Asks to move the Dec 4 comment date on ISO-NE’s filing to Jan 14, 2027, with a ruling by Nov 30. Its footnote 3 cites the filing under MISO’s docket numbers, an error in the motion.",
    },
    dccext1125: {
      label: "Data Center Coalition, motion for extension of time, ER27-559, ER27-577 and ER27-578", short: "Data Center Coalition motion", org: "Data Center Coalition", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261125-5153", published: "2026-11-25", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261125-5153. Asks for a 10-day extension on SPP’s three filings, to Dec 21, 2026, and a ruling by Dec 1.",
    },
    antora1125: {
      label: "Antora Energy, answer in support of the extension motion, ER27-578-000", short: "Antora answer", org: "Antora Energy", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261125-5179", published: "2026-11-25", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261125-5179. Supports Jan 15, 2027 on SPP’s Price Adaptive Load Service filing, or Dec 17 at the least.",
    },
    cegans1124: {
      label: "Constellation, answer in opposition to PJM’s motion to withdraw, ER26-1479-002", short: "Constellation answer", org: "Constellation Energy Generation", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5244", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261124-5244. Span in sources/news-evidence.json.",
    },
    nercrop1021: {
      label: "NERC, petition to register computational load owners and operators, RR27-1-000", short: "NERC registry petition", org: "North American Electric Reliability Corporation", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261021-5204", published: "2026-10-21", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261021-5204. Span in sources/news-evidence.json.",
    },
    nercstd1117: {
      label: "NERC, petition for approval of computational load reliability standards, RD27-3-000 (pages 1 to 66 of 4,906)", short: "NERC standards petition", org: "North American Electric Reliability Corporation", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261117-5143", published: "2026-11-17", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261117-5143.",
    },
    cnf1117rd: {
      label: "FERC combined notice of filings, 20261117-3139", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261117-3139", published: "2026-11-17", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261117-3139.",
    },
    caisowd1118: {
      label: "CAISO, notice of withdrawal and motion to terminate ER27-506", short: "CAISO withdrawal", org: "California ISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261118-5188", published: "2026-11-18", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261118-5188.",
    },
    caisoamd1118: {
      label: "CAISO, amendment changing the filing code in ER27-506", short: "CAISO amendment", org: "California ISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261118-5181", published: "2026-11-18", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261118-5181.",
    },
    dccnerc1120: {
      label: "Data Center Coalition, protest and comments in RR27-1-000", short: "Data Center Coalition comments", org: "Data Center Coalition", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5383", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5383. Span in sources/news-evidence.json.",
    },
    ecanerc1120: {
      label: "Electricity Customer Alliance, comments in RR27-1-000", short: "Electricity Customer Alliance comments", org: "Electricity Customer Alliance", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5367", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5367.",
    },
    ecxnerc1120: {
      label: "EdgeConneX, motion to intervene and comments in RR27-1-000", short: "EdgeConneX comments", org: "EdgeConneX", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5213", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5213.",
    },
    qtsnerc1120: {
      label: "QTS Data Centers, comments in RR27-1-000", short: "QTS comments", org: "QTS Data Centers", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5382", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5382.",
    },
    pjmnerc1120: {
      label: "PJM, comments in RR27-1-000", short: "PJM comments", org: "PJM Interconnection", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5332", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5332.",
    },
    appanerc1120: {
      label: "APPA, LPPC and TAPS, comments in RR27-1-000", short: "Public power comments", org: "American Public Power Association", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5390", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5390.",
    },
    elconnerc1120: {
      label: "ELCON, comments in RR27-1-000", short: "ELCON comments", org: "Electricity Consumers Resource Council", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5356", published: "2026-11-20", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261120-5356.",
    },
    misozgia1123: {
      label: "MISO, response to the Oct 9 deficiency letter, ER26-3552-001", short: "MISO deficiency response", org: "MISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261123-5262", published: "2026-11-23", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261123-5262.",
    },
    cheyenne1124: {
      label: "Cheyenne Light, Fuel and Power, filing of three Load Facility Expansion Agreements, ER27-634-000", short: "Cheyenne Light filing", org: "Cheyenne Light, Fuel and Power", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5256", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261124-5256. Span in sources/news-evidence.json.",
    },
    caisoltrs1116: {
      label: "Startrans, SCE and DCR Transmission, letters filed in EL26-71-000 on Nov 16", short: "EL26-71 letters", org: "Startrans IO, Southern California Edison and DCR Transmission", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261116-5301", published: "2026-11-16", captured: "2026-11-28",
      note: "Read against the originals. Startrans (20261116-5301, filed again as 20261116-5399 with the same text) says the order’s amendments do not reach its tariff because it holds only minority interests and administers no transmission service. SCE (20261116-5387) and DCR Transmission (20261116-5388) point to their own filings in ER27-508 and ER27-512. eLibrary describes all four as responses to the show cause order.",
    },
    acpans1124: {
      label: "American Clean Power Association and Southern Renewable Energy Association, answer to MISO’s answer, ER27-25-000", short: "Clean power trades answer", org: "American Clean Power Association", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261124-5183", published: "2026-11-24", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261124-5183, 14 pages. Span in sources/news-evidence.json.",
    },
    ejreply1125: {
      label: "Clean Energy Advocates and Community Organizations, reply with testimony of Houtan Moaveni, ER27-25-000", short: "Advocates reply", org: "Earthjustice and others", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261125-5114", published: "2026-11-25", captured: "2026-11-28",
      note: "FERC eLibrary accession 20261125-5114, 71 pages. The 19-page reply was read; the attached testimony was read in its summary of findings only.",
    },
    misoans1125: {
      label: "MISO, second answer in ER27-25-000", short: "MISO second answer", org: "Midcontinent Independent System Operator", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261125-5212", published: "2026-11-25", captured: "2026-11-28",
      note: "Read against the original; FERC eLibrary accession 20261125-5212, 12 pages. Span in sources/news-evidence.json.",
    },
    shapiro1118: {
      label: "“Governor Josh Shapiro Statement on Vote by PJM Members to Entrench Corporate Control of Grid”", short: "Gov. Shapiro statement", org: "Commonwealth of Pennsylvania, Office of the Governor", tier: "secondary",
      url: "https://www.pa.gov/governor/newsroom/2026-press-releases/gov--shapiro-statement-on-vote-by-pjm-members",
      published: "2026-11-18", captured: "2026-11-28",
      note: "Read on the page. The statement gives no vote count and does not name the meeting. Span in sources/news-evidence.json.",
    },
    mdopc1118: {
      label: "Maryland Office of People’s Counsel bulletin on the consumer advocates’ letter to the PJM Board", short: "Maryland OPC bulletin", org: "Maryland Office of People’s Counsel", tier: "secondary",
      url: "https://content.govdelivery.com/accounts/MDOPC/bulletins/43354ce",
      published: "2026-11-18", captured: "2026-11-28",
      note: "Read on the page. The letter it describes was not read. Spans in sources/news-evidence.json.",
    },
    jcaletter1118: {
      label: "Consumer advocates’ letter to the PJM Board urging postponement of the 2029/2030 capacity auction", short: "Advocates’ letter", org: "Eight consumer advocate offices (posted by PJM)", tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/who-we-are/public-disclosures/2026/20261119-several-consumer-advocates-letter-pjm-board-urging-postponement-upcoming-bra.pdf",
      published: "2026-11-18", captured: "2026-12-03",
      note: "Four pages dated Nov 18, 2026, posted in PJM's public disclosures under a Nov 19 file name; page 4 is the signature page. Read end to end; committed as sources/originals/pjm-20261118-consumer-advocates-letter-postpone-bra.pdf. Spans in sources/news-evidence.json.",
    },
    pjmboard1125: {
      label: "PJM Board reply to the consumer advocates’ letter urging postponement of the 2029/2030 capacity auction", short: "PJM Board reply", org: "PJM Board of Managers (Paula Conboy, Chair)", tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/about-pjm/who-we-are/public-disclosures/2026/20261125-board-response-to-the-consumer-advocates-letter-urging-postponement-of-upcoming-bra.pdf",
      published: "2026-11-25", captured: "2026-12-03",
      note: "Two pages dated Nov 25, 2026, signed by Board Chair Paula Conboy. Read end to end; committed as sources/originals/pjm-20261125-board-response-consumer-advocates-bra.pdf. Spans in sources/news-evidence.json.",
    },
    fercmtg1217: {
      label: "FERC Commission Meeting, December 2026 Open Meeting (scheduled stream)", short: "FERC Dec 17 stream", org: "FERC (YouTube)", tier: "ferc",
      url: "https://www.youtube.com/watch?v=D9Se_YHimnc", published: "2026-12-10", captured: "2026-12-11",
      note: "Listed on FERC's YouTube channel on Dec 11 as an upcoming stream with a Dec 17 release date. FERC's events page lists the meeting at 10 a.m. Eastern. No agenda or Sunshine Act notice was published as of Dec 11.",
    },
    fercmtg1119: {
      label: "FERC Commission Meeting, November 2026 Open Meeting", short: "FERC Nov 19 meeting", org: "FERC (YouTube)", tier: "ferc",
      url: "https://www.youtube.com/watch?v=lC9v-RxvIpY", published: "2026-11-19", captured: "2026-12-11",
      note: "Original English auto-captions committed as sources/videos/text/lC9v-RxvIpY.txt; timestamped quotes in sources/videos/chapters.json, checked by tools/verify-record.mjs.",
    },
    dcc1207: {
      label: "Data Center Coalition motion to intervene and protest, ER27-522-000", short: "DCC protest", org: "Data Center Coalition", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261207-5273", published: "2026-12-07", captured: "2026-12-11",
      note: "Read against the original (sources/filings/text). Asks FERC to reject PJM’s operational requirements filing; protest at pp. 4 to 5.",
    },
    msft1207: {
      label: "Microsoft motion to intervene, comments and protest, ER27-522-000", short: "Microsoft protest", org: "Microsoft Corporation", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261207-5258", published: "2026-12-07", captured: "2026-12-11",
      note: "Read against the original. Asks FERC to reject the filing without prejudice and give guidance for a refiling (p. 6).",
    },
    imm1208: {
      label: "Independent Market Monitor for PJM, comments on the PJM Transmission Owners’ filing, ER27-520-000", short: "IMM comments, ER27-520", org: "Monitoring Analytics, LLC", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261208-5005", published: "2026-12-08", captured: "2026-12-11",
      note: "Read against the original. Says the transmission owners have not shown the changes are just and reasonable (p. 2).",
    },
    neca1204: {
      label: "Joint partial protest of the Massachusetts Attorney General and other New England consumer advocates, ER27-484-000", short: "NE advocates’ protest", org: "Massachusetts Attorney General et al.", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261204-5233", published: "2026-12-04", captured: "2026-12-11",
      note: "Read against the original. Protests the Large Load Cost Recovery Agreement and its cost allocation (p. 7).",
    },
    ext1204: {
      label: "FERC notice granting extension of time, ER27-512-000 and ER27-523-000", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261204-3068", published: "2026-12-04", captured: "2026-12-11",
      note: "Read against the original. Moves comments on ER27-512 and ER27-523 to Dec 16.",
    },
    den1204: {
      label: "FERC notice denying extension of time, ER27-499-000 et al.", short: "FERC denial notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261204-3066", published: "2026-12-04", captured: "2026-12-11",
      note: "Read against the original. Comments in six dockets stay due Dec 7.",
    },
    pjmtos1204: {
      label: "PJM Transmission Owners, amendment to filing, ER27-520-001", short: "PJM owners’ amendment", org: "PJM Transmission Owners", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261204-5136", published: "2026-12-04", captured: "2026-12-19",
      note: "Read against the original (transmittal letter). Adds Schedule 12 subsections (f)(6)(C) and (D), omitted from the Nov 16 tariff records, and asks FERC to keep the Jan 15, 2027 comment date.",
    },
    cnf1204: {
      label: "FERC Combined Notice of Filings #1, December 4, 2026", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261204-3084", published: "2026-12-04", captured: "2026-12-19",
      note: "Read against the original. Sets 5 p.m. Eastern, Dec 28, 2026 for comments on ER27-520-001.",
    },
    errata1215: {
      label: "FERC errata notice extending comment period, ER27-520-001", short: "FERC errata notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261215-3013", published: "2026-12-15", captured: "2026-12-19",
      note: "Read against the original. Corrects the ER27-520-001 comment date from Dec 28, 2026 to 5 p.m. Eastern, Jan 15, 2027.",
    },
    atc1214: {
      label: "ATC and MISO, response to deficiency letter, ER26-3531-001", short: "ATC deficiency response", org: "American Transmission Company and MISO", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261214-5330", published: "2026-12-14", captured: "2026-12-19",
      note: "Read against the original (transmittal letter, pages 1 to 4 and the answers on aggregation). Moves the ATC Large Load definition to 50 MW and says the more restrictive of ATC’s and MISO’s criteria governs.",
    },
    nyto1214: {
      label: "New York Transmission Owners, effective date amendment, ER27-529-001", short: "New York owners’ amendment", org: "New York Transmission Owners", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261214-5309", published: "2026-12-14", captured: "2026-12-19",
      note: "Read against the original. Moves the Attachment LL revisions and pro forma Facilities Study Agreement from Feb 1 to April 1, 2027; the other agreements keep May 1, 2028.",
    },
    cnf1214: {
      label: "FERC Combined Notice of Filings #1, December 14, 2026", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261214-3083", published: "2026-12-14", captured: "2026-12-19",
      note: "Read against the original. Lists ER27-529-001 with comments due 5 p.m. Eastern, Jan 4, 2027.",
    },
    errata1218: {
      label: "FERC errata to the Dec 14 combined notice, ER27-529-001", short: "FERC errata notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261218-3029", published: "2026-12-18", captured: "2026-12-19",
      note: "Read against the original. Corrects the ER27-529-001 comment date to 5 p.m. Eastern, Jan 11, 2027.",
    },
    cnf1215: {
      label: "FERC Combined Notice of Filings #1, December 15, 2026", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261215-3085", published: "2026-12-15", captured: "2026-12-19",
      note: "Read against the original. Comments due 5 p.m. Eastern: ER26-3531-001 Jan 4, 2027; ER27-815-000 Jan 5, 2027.",
    },
    spp815: {
      label: "SPP, Uninstructed Load Deviation charges for CHILLs, ER27-815-000", short: "SPP deviation charges", org: "Southwest Power Pool", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261215-5232", published: "2026-12-15", captured: "2026-12-19",
      note: "Read against the original (transmittal letter, pages 1 to 5). Asks for an order by March 15, 2027; implementation targeted for the second quarter of 2028.",
    },
    miso1218: {
      label: "MISO, response to deficiency letter on large-load reliability requirements, ER26-3650-001", short: "MISO deficiency response", org: "Midcontinent Independent System Operator", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261218-5230", published: "2026-12-18", captured: "2026-12-19",
      note: "Read against the original (transmittal letter, pages 1 to 3). Explains the coordination test for aggregating facilities and renews the Dec 4, 2026 effective date.",
    },
    cnf1218: {
      label: "FERC Combined Notice of Filings #1, December 18, 2026", short: "FERC combined notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261218-3086", published: "2026-12-18", captured: "2026-12-19",
      note: "Read against the original. Comments on ER26-3650-001 and ER27-868-000 due 5 p.m. Eastern, Jan 8, 2027.",
    },
    ext529: {
      label: "FERC notice of extension of time, ER27-529-000", short: "FERC extension notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261207-3045", published: "2026-12-07", captured: "2026-12-11",
      note: "Read against the original. NYISO asked to move comments on the New York Transmission Owners’ filing from Dec 7 to Dec 18; FERC extended them to Dec 14.",
    },
    jcacourt1210: {
      label: "Petition for review in the D.C. Circuit of the backstop orders, with FERC transmittal letter, ER26-3380 and EL26-108", short: "D.C. Circuit petition", org: "Maryland Office of People’s Counsel, New Jersey Division of Rate Counsel, D.C. Office of the People’s Counsel", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261210-5297", published: "2026-12-10", captured: "2026-12-11",
      note: "Read against the original. Seeks review of the Sep 29 backstop order (196 FERC ¶ 61,245) and the Nov 30 rehearing notice. The letter reports a Sixth Circuit petition on the same orders on Dec 9 by East Kentucky Power Cooperative (No. 26-4108) and asks FERC to notify the Judicial Panel on Multidistrict Litigation.",
    },
    rehden1210: {
      label: "FERC notice of denial of rehearing by operation of law, ER26-3515-001", short: "FERC rehearing notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261210-3007", published: "2026-12-10", captured: "2026-12-11",
      note: "Read against the original; 197 FERC ¶ 62,137. Rehearing of the Oct 9 registry order (197 FERC ¶ 61,019) is deemed denied; FERC will address the requests in a future order and may modify the Oct 9 order.",
    },
    udive1119: {
      label: "Utility Dive on the ratepayer advocates’ request to postpone PJM’s December capacity auction", short: "Utility Dive", org: "Utility Dive (Ethan Howland)", tier: "secondary",
      url: "https://www.utilitydive.com/news/ratepayer-advocates-pjm-market-monitor-capacity-auction/875165/",
      published: "2026-11-19", captured: "2026-11-28",
      note: "Read end to end on the page. Names the eight signing offices, the Dec 9 to Dec 15 auction window, the requested reply date of Nov 23 and PJM’s emailed response. Span in sources/news-evidence.json.",
    },
    lars1130: {
      label: "FERC deficiency letter to MISO on the Large Load Addition Resource Study, ER27-25-000", short: "FERC deficiency letter", org: "FERC, Office of Energy Market Regulation", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261130-3027", published: "2026-11-30", captured: "2026-11-30",
      note: "Read against the original; FERC eLibrary accession 20261130-3027, issued by the Division of Electric Power Regulation, Central. Asks MISO what it means for a paired load to cease using its transmission service and what happens if it resumes; whether a paired generator granted Network Resource Interconnection Service of up to 150% of the load's peak demand is restricted to serving that load or can serve any load in the zone; how a generator without an interconnection agreement is modeled as an alternative transmission solution; how a same-zone rule ensures deliverability; whether a LARS application is a request for transmission service; and what three undefined terms mean. MISO has 60 days to respond; the response is an amendment and sets a new filing date.",
    },
    rehden1130: {
      label: "FERC notice of denial of rehearing by operation of law, ER26-3380-001 and EL26-108-001", short: "FERC rehearing notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261130-3007", published: "2026-11-30", captured: "2026-11-30",
      note: "Read against the original; FERC eLibrary accession 20261130-3007, 197 FERC ¶ 62,113, signed by Secretary Debbie-Anne A. Reese. The rehearing requests of the Sep 29 backstop order (196 FERC ¶ 61,245) may be deemed denied because FERC did not act within 30 days; they will be addressed in a future order, and FERC may modify or set aside the Sep 29 order.",
    },
    heinrich1119: {
      label: "“Heinrich: Senate Passage of Landmark Bipartisan Permitting Deal Will Lower Electricity Bills, Hold Data Centers Accountable …”", short: "Sen. Heinrich release", org: "U.S. Senate Committee on Energy and Natural Resources (Democrats)", tier: "secondary",
      url: "https://www.energy.senate.gov/press/dem/heinrich-senate-passage-of-landmark-bipartisan-permitting-deal-will-lower-electricity-bills-hold-data-centers-accountable-create-over-one-hundred-thousand-jobs-reduce-carbon-emissions/",
      published: "2026-11-19", captured: "2026-11-30",
      note: "Read on the page. The release gives no vote tally and no bill number, and does not mention FERC or interconnection. Its $55 billion figure is a Grid Strategies estimate the release cites. The House must still pass the bill.",
    },
    nypost1130: {
      label: "“NYC data-center protesters spend two hours begging to get arrested outside Hakeem Jeffries’ office”", short: "New York Post", org: "New York Post (via Yahoo News)", tier: "secondary",
      url: "https://www.yahoo.com/news/politics/articles/nyc-data-center-protesters-spend-225206002.html",
      published: "2026-11-30", captured: "2026-11-30",
      note: "Read on the page (Kevin Sheehan, Ryan King and David Propper). Source of the Jeffries quote and the Nov 19 Senate passage date. The NYPD gave no arrest count. Span in sources/news-evidence.json.",
    },
    jcacomplaint1127: {
      label: "Complaint of Joint Consumer Advocates, EL27-21-000", short: "Consumer advocates’ complaint", org: "Joint Consumer Advocates", tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/documents/ferc/filings/2026/20261127-el27-21-000.pdf", published: "2026-11-27", captured: "2026-12-13",
      note: "eLibrary 20261127-5060. Opening read.",
    },
    jcanotice1203: {
      label: "FERC notice of comment period, EL27-21-000", short: "FERC notice", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261203-3090", published: "2026-12-03", captured: "2026-12-13",
      note: "Read against the original. Answers due 5 p.m. Eastern, Dec 17, 2026.",
    },
    elibrary1213: {
      label: "FERC eLibrary docket sheets, read Dec 13", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-484&sub_docket=000",
      undated: true, captured: "2026-12-13", note: "All 70 sheets read in full on Dec 13, rows through Dec 11, plus the EL27-21 sheet. No applicant search was run.",
    },
    elibrary1203: {
      label: "FERC eLibrary docket sheets, read Dec 3", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-454&sub_docket=000",
      undated: true, captured: "2026-12-03", note: "Nov 30 to Dec 3: all 70 sheets read in full, including AD26-7 (151 rows, nothing new). Eleven sheets timed out or returned HTTP 503 on the first four attempts and were read later on Dec 3. 182 rows were new, most of them doc-less interventions. All 44 listed documents were downloaded and read, among them the Nov 30 protests in ER27-454, FERC’s Dec 1 extension notices in ER27-577 and ER27-578, its Dec 1 order dropping Valley Electric from the CAISO case, and NYISO’s Dec 2 motion for more time in ER27-529. No applicant search was run.",
    },
    elibrary1130: {
      label: "FERC eLibrary docket sheets, read Nov 30", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-454&sub_docket=000",
      undated: true, captured: "2026-11-30", note: "Nov 24 to Nov 30: all rows checked on 70 sheets, and AD26-7 (governance) read in full, 151 rows, newest Nov 10 (126 accessions in the window, 108 new, 93 of them doc-less interventions). Fifteen documents were new; fourteen were downloaded and read. Cheyenne Light’s Nov 24 expansion agreements (ER27-634, 20261124-5257) are its only three files, and all three are filed as privileged, so none is public. No FERC ruling on the pending extension motions (ER27-484, ER27-527, SPP’s three dockets) was on any sheet. SPP’s Nov 20 response in EL26-68 was still not on that docket’s public sheet. No applicant search was run.",
    },
    elibrary1128: {
      label: "FERC eLibrary docket sheets, read Nov 28", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL26-68&sub_docket=000",
      undated: true, captured: "2026-11-28", note: "Nov 22 to Nov 28: all rows checked on 65 sheets (124 new accessions, none missing against the baseline). No applicant search was run. Twenty-one documents were downloaded and read. SPP’s Nov 20 response in EL26-68 was not on that sheet.",
    },
    elibrary1121: {
      label: "FERC eLibrary docket sheets and SPP applicant search, read Nov 21", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL26-68&sub_docket=000",
      undated: true, captured: "2026-11-21", note: "Nov 17 to Nov 21: all rows checked on 65 sheets (168 new rows, none missing against the baseline), plus an eLibrary general search by applicant for Southwest Power Pool, Nov 18 to Nov 21 (16 results), which found ER27-559, ER27-577 and ER27-578. Nothing new on the six show cause sheets except two comments by an individual and PJM’s Nov 18 notice of its filings.",
    },
    pjmmc1118: {
      label: "Members Committee agenda, Nov 18, 2026 (as of Nov 11)", short: "PJM agenda", org: "PJM Interconnection", tier: "secondary",
      url: "https://www.pjm.com/-/media/DotCom/committees-groups/committees/mc/2026/20261118/20261118-agenda.pdf",
      published: "2026-11-11", captured: "2026-11-15",
      note: "Five pages. Item 2 asks the committee to approve the governance revisions that follow the Sept 30 term sheet. Item 7 is a Board discussion with stakeholders that names the new large load initiatives. Text in sources/news-evidence.json.",
    },
    udive1111: {
      label: "\u201cFERC\u2019s LaCerte weighs in on midterms, PJM and utility monopolies\u201d", short: "Utility Dive", org: "Utility Dive (Ethan Howland)", tier: "secondary",
      url: "https://www.utilitydive.com/news/ferc-lacerte-midterms-pjm-utility/874353/",
      published: "2026-11-11", captured: "2026-11-15",
      note: "Question-and-answer interview, read end to end on the raw page. Utility Dive says it met Commissioner LaCerte on Monday, Nov 9, at the state regulators’ annual meeting in San Juan. Spans in sources/news-evidence.json.",
    },
    exelon1103: {
      label: "Complaint Requesting Fast Track Processing of Exelon Corporation, EL27-11-000",
      org: "Exelon Corporation (filed at FERC, accession 20261103-5191)",
      short: "Exelon complaint",
      tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261103-5191",
      published: "2026-11-03",
      captured: "2026-11-09",
      note: "Sixty-one pages with the Nicholson and Sears affidavits attached separately (not read). Read and committed as sources/text/abeyance/complaint-el27-11-exelon.txt.",
      text: "sources/text/abeyance/complaint-el27-11-exelon.txt",
    },
    elibrary1217: {
      label: "FERC eLibrary docket sheets, read Dec 17", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=ER27-517&sub_docket=000",
      undated: true, captured: "2026-12-17", note: "Dec 13 to Dec 17: all 70 sheets read through mid-day Dec 17; 206 new rows, 94 doc-less. No FERC order, notice or deficiency letter in any of them, and general searches (large load, co-located, show cause, computational load) found no FERC issuance. EL26-68 had no new rows. EL27-21 lists West Virginia PSC comments supporting the complaint (20261216-5374). Dec 14 and Dec 16 filers are named from the sheets’ descriptions.",
    },
    fercsum1217: {
      label: "Summaries | December 2026 Commission Meeting", short: "FERC meeting summaries", org: "FERC", tier: "ferc",
      url: "https://www.ferc.gov/news-events/news/summaries-december-2026-commission-meeting", published: "2026-12-17", captured: "2026-12-17",
      note: "Captured in an authenticated browser about 1 p.m. Eastern; the page is Cloudflare-gated for scripts. Order links come once issued; the E-1 order was not posted then. Span in sources/news-evidence.json.",
    },
    e1order1217: {
      label: "Order on Rehearing, Clarification, and Compliance Filing, EL25-49-003 (197 FERC ¶ 61,193)",
      short: "FERC E-1 order", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-3080",
      published: "2026-12-17", captured: "2026-12-17",
      note: "Accession 20261217-3080, 127 pages, no separate statements in the order. Read from ferc.gov's PDF (eLibrary serves the same order as DOCX) and committed as sources/text/abeyance/order-el25-49-003-pjm-colocation.txt.",
      text: "sources/text/abeyance/order-el25-49-003-pjm-colocation.txt",
    },
    elibrary1217pm: {
      label: "FERC eLibrary docket sheets, read the evening of Dec 17", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL27-21&sub_docket=000",
      undated: true, captured: "2026-12-17", note: "All 70 baseline sheets read again for Dec 17 about 7:40 p.m. Eastern (ER27-634 and RD27-3 on retry), plus EL27-21 and EL27-27: 16 new rows on the baseline sheets, the E-1 order (20261217-3080) among them. Filings made after 5 p.m. can post the next day.",
    },
    pjmjca1217: {
      label: "Response of PJM Interconnection, L.L.C. to the Nov 27 complaint, EL27-21-000", short: "PJM answer", org: "PJM Interconnection (filed at FERC, accession 20261217-5306)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5306",
      published: "2026-12-17", captured: "2026-12-17", note: "Twenty pages plus an affidavit. Text committed as sources/filings/text/20261217-5306_001.txt.",
    },
    p3epsa1217: {
      label: "Protest of the PJM Power Providers Group and the Electric Power Supply Association, EL27-21-000", short: "P3 and EPSA protest", org: "PJM Power Providers Group and EPSA (filed at FERC, accession 20261217-5302)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5302",
      published: "2026-12-17", captured: "2026-12-17", note: "Text committed as sources/filings/text/20261217-5302_001.txt.",
    },
    duqjca1217: {
      label: "Comments of Duquesne Light Company, EL27-21-000", short: "Duquesne Light comments", org: "Duquesne Light Company (filed at FERC, accession 20261217-5360)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5360",
      published: "2026-12-17", captured: "2026-12-17", note: "Text committed as sources/filings/text/20261217-5360_001.txt.",
    },
    immjca1217: {
      label: "Comments of the Independent Market Monitor for PJM, EL27-21-000", short: "Market Monitor comments", org: "Monitoring Analytics, LLC (filed at FERC, accession 20261217-5498)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5498",
      published: "2026-12-17", captured: "2026-12-18", note: "Filed after 5 p.m. Eastern on Dec 17 and posted Dec 18. Twelve pages. Text committed as sources/filings/text/20261217-5498_001.txt.",
    },
    misoltrp1217: {
      label: "Order Denying Complaint, EL25-109-000 (197 FERC ¶ 61,194)", short: "FERC MISO order", org: "FERC", tier: "ferc",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-3052",
      published: "2026-12-17", captured: "2026-12-27", note: "Fifty-nine pages, read from ferc.gov's PDF. Text committed as sources/text/abeyance/order-el25-109-miso-long-range.txt.",
      text: "sources/text/abeyance/order-el25-109-miso-long-range.txt",
    },
    aespiqua1217: {
      label: "AES Ohio construction service agreement with J5, LLC, ER27-852-000", short: "AES Ohio filing", org: "The Dayton Power and Light Company (filed at FERC, accession 20261217-5158)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5158",
      published: "2026-12-17", captured: "2026-12-27", note: "Fifteen-page letter plus the redacted agreement. Text committed as sources/filings/text/20261217-5158_001.txt.",
    },
    pseg1218: {
      label: "PSE&G Transmission Extension Agreement, ER27-868-000", short: "PSE&G filing", org: "Public Service Electric and Gas Company (filed at FERC, accession 20261218-5278)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261218-5278",
      published: "2026-12-18", captured: "2026-12-27", note: "Twenty-two-page letter, public version; customer name, project size and dollar amounts are redacted. Text committed as sources/filings/text/20261218-5278_001.txt; pages 1 and 8 have no extractable text, so read those on eLibrary.",
    },
    etec1217: {
      label: "Answer of East Texas Electric Cooperative, ER27-369-000", short: "East Texas cooperative answer", org: "East Texas Electric Cooperative (filed at FERC, accession 20261217-5406)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5406",
      published: "2026-12-17", captured: "2026-12-27", note: "Eighteen pages. Text committed as sources/filings/text/20261217-5406_001.txt.",
    },
    swepco1207: {
      label: "Answer of Southwestern Electric Power Company, ER27-369-000", short: "SWEPCO answer", org: "Southwestern Electric Power Company (filed at FERC, accession 20261207-5260)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261207-5260",
      published: "2026-12-07", captured: "2026-12-27", note: "Text committed as sources/filings/text/20261207-5260_001.txt.",
    },
    elibrary1218pm: {
      label: "FERC eLibrary docket sheets, read the afternoon of Dec 18", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL27-21&sub_docket=000",
      undated: true, captured: "2026-12-18", note: "All 70 baseline sheets read for Dec 18 about 12:20 p.m. Eastern (seven on retry), plus EL27-21, EL27-27, EL26-68 and EL27-11 for Dec 15 to 18. One new filing with a document: the Market Monitor's EL27-21 comments (20261217-5498). Every Dec 18 row was a motion to intervene in EL27-27, from the Pennsylvania PUC, the Pennsylvania Office of Consumer Advocate, the PJM Power Providers Group, Talen and two others. No FERC order or notice in any of these dockets on Dec 18, and SPP's Nov 20 response was still not on the EL26-68 sheet.",
    },
    pjmexelon1221: {
      label: "PJM answer to Exelon’s complaint, EL27-11-000", short: "PJM answer", org: "PJM Interconnection (filed at FERC, accession 20261221-5435)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5435",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5435_001.txt.",
    },
    immexelon1221: {
      label: "Market Monitor comments on Exelon’s complaint, EL27-11-000", short: "Market Monitor comments", org: "Monitoring Analytics, LLC (filed at FERC, accession 20261221-5458)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5458",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5458_001.txt.",
    },
    p3epsa1221: {
      label: "P3 and EPSA protest of Exelon’s complaint, EL27-11-000", short: "P3 and EPSA protest", org: "PJM Power Providers Group and EPSA (filed at FERC, accession 20261221-5255)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5255",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5255_001.txt.",
    },
    talen1221: {
      label: "Talen filing on Exelon’s complaint, EL27-11-000", short: "Talen filing", org: "Talen Energy Corporation (filed at FERC, accession 20261221-5396)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5396",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5396_001.txt.",
    },
    ceg1221: {
      label: "Constellation filing on Exelon’s complaint, EL27-11-000", short: "Constellation filing", org: "Constellation Energy Generation, LLC (filed at FERC, accession 20261221-5477)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5477",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5477_001.txt.",
    },
    vistra1221: {
      label: "Vistra filing on Exelon’s complaint, EL27-11-000", short: "Vistra filing", org: "Vistra Corp. (filed at FERC, accession 20261221-5334)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5334",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5334_001.txt.",
    },
    nrg1221: {
      label: "NRG protest of Exelon’s complaint, EL27-11-000", short: "NRG protest", org: "NRG Companies (filed at FERC, accession 20261221-5391)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5391",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5391_001.txt.",
    },
    aeu1221: {
      label: "Advanced Energy United filing on Exelon’s complaint, EL27-11-000", short: "Advanced Energy United filing", org: "Advanced Energy United (filed at FERC, accession 20261221-5309)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5309",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5309_001.txt.",
    },
    njbpu1221: {
      label: "New Jersey Board of Public Utilities comments, EL27-11-000", short: "New Jersey BPU comments", org: "New Jersey Board of Public Utilities (filed at FERC, accession 20261221-5371)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5371",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5371_001.txt.",
    },
    jca1221: {
      label: "Joint Consumer Advocates filing on Exelon’s complaint, EL27-11-000", short: "Consumer advocates’ filing", org: "Joint Consumer Advocates (filed at FERC, accession 20261221-5417)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5417",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5417_001.txt.",
    },
    sppresp1120: {
      label: "SPP response to the show cause order, EL26-68-000", short: "SPP response", org: "Southwest Power Pool, Inc. (filed at FERC, accession 20261120-5436)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261120-5436",
      published: "2026-11-20", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261120-5436_001.txt.",
    },
    spptog1221: {
      label: "SPP Transmission Owner Group comments, EL26-68-000", short: "SPP transmission owners’ comments", org: "SPP Transmission Owner Group (filed at FERC, accession 20261221-5329)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5329",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5329_001.txt.",
    },
    silverton1221: {
      label: "Silverton Power comments, EL26-68-000", short: "Silverton comments", org: "Silverton Power, Inc. (filed at FERC, accession 20261221-5383)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5383",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5383_001.txt.",
    },
    voltus1221: {
      label: "Voltus comments, EL26-68-000", short: "Voltus comments", org: "Voltus, Inc. (filed at FERC, accession 20261221-5285)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5285",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5285_001.txt.",
    },
    luminary1221: {
      label: "Luminary Strategies comments, EL26-68-000", short: "Luminary comments", org: "Luminary Strategies, LLC (filed at FERC, accession 20261221-5349)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5349",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5349_001.txt.",
    },
    crusoe1221: {
      label: "Crusoe comments, EL26-68-000", short: "Crusoe comments", org: "Crusoe Technologies LLC (filed at FERC, accession 20261221-5369)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5369",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5369_001.txt.",
    },
    cea1221: {
      label: "Clean Energy Advocates comments, EL26-68-000", short: "Clean Energy Advocates comments", org: "Clean Energy Advocates (filed at FERC, accession 20261221-5455)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5455",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5455_001.txt.",
    },
    iti1221: {
      label: "ITI comments, EL26-68-000", short: "ITI comments", org: "Information Technology Industry Council (filed at FERC, accession 20261221-5203)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5203",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5203_001.txt.",
    },
    invenergy1221: {
      label: "Invenergy comments, EL26-68-000", short: "Invenergy comments", org: "Invenergy (filed at FERC, accession 20261221-5454)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5454",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5454_001.txt.",
    },
    cnf1221: {
      label: "FERC Combined Notice of Filings #1, December 21, 2026", short: "FERC combined notice", org: "FERC",
      tier: "ferc", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-3102",
      published: "2026-12-21", captured: "2026-12-22", note: "Read against the original. Comments on EL27-27-000 due 5 p.m. Eastern, Jan 5, 2027.",
    },
    paoca1221: {
      label: "Pennsylvania Office of Consumer Advocate comments, EL27-11-000", short: "Pennsylvania OCA comments", org: "Pennsylvania Office of Consumer Advocate (filed at FERC, accession 20261221-5337)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261221-5337",
      published: "2026-12-21", captured: "2026-12-22", note: "Text committed as sources/filings/text/20261221-5337_001.txt.",
    },
    pjmbra2930: {
      label: "2029/2030 Base Residual Auction Report", short: "PJM auction report", org: "PJM Interconnection",
      tier: "secondary", url: "https://www.pjm.com/-/media/DotCom/markets-ops/rpm/rpm-auction-info/2029-2030/2029-2030-bra-results-report.pdf",
      published: "2026-12-22", captured: "2026-12-22", note: "Twenty pages. Executive summary, planning parameters and the no-cap simulation read against the original (PDF pp. 6 to 9 and 20). The 16,313 MW shortfall is for the whole region, counting capacity committed under the Fixed Resource Requirement up to its obligation.",
    },
    pjmpr1222: {
      label: "“PJM Capacity Auction Underscores Urgent Need for New Electricity Supply”", short: "PJM news release", org: "PJM Interconnection (PR Newswire)",
      tier: "secondary", url: "https://www.prnewswire.com/news-releases/pjm-capacity-auction-underscores-urgent-need-for-new-electricity-supply-302973983.html",
      published: "2026-12-22", captured: "2026-12-22", note: "PJM’s release on the 2029/30 auction. Figures match the auction report.",
    },
    elibrary1222: {
      label: "FERC eLibrary docket sheets, read Dec 22", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL26-68&sub_docket=000",
      undated: true, captured: "2026-12-22", note: "All 77 baseline sheets read for Dec 18 through mid-day Dec 22, some on retry, plus EL26-68 again from Nov 20. No row in the baseline was dropped. SPP's Nov 20 response (20261120-5436) is now on the EL26-68 sheet.",
    },
    pjmgov1230: {
      label: "PJM governance and stakeholder process reforms, ER27-978-000", short: "PJM governance filing", org: "PJM Interconnection (filed at FERC, accession 20261230-5197)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261230-5197",
      published: "2026-12-30", captured: "2027-01-01", note: "Transmittal letter, 116 pages, read against the original. Attachment text, except the marked tariff sheets, is committed under sources/filings/text.",
    },
    pjmtogov1230: {
      label: "PJM Transmission Owners’ amendments to the Consolidated Transmission Owners Agreement, ER27-965-000", short: "Transmission owners’ agreement filing", org: "PJM Transmission Owners (filed at FERC, accession 20261230-5019)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261230-5019",
      published: "2026-12-30", captured: "2027-01-01", note: "Transmittal letter, 42 pages, read against the original.",
    },
    pseg1230: {
      label: "PSE&G’s second Transmission Extension Agreement, ER27-977-000", short: "PSE&G second filing", org: "Public Service Electric and Gas Company (filed at FERC, accession 20261230-5191)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261230-5191",
      published: "2026-12-30", captured: "2027-01-01", note: "Public version; customer name, project size and dollar amounts are redacted.",
    },
    cnf1230: {
      label: "FERC Combined Notice of Filings #1, December 30, 2026", short: "FERC combined notice", org: "FERC",
      tier: "ferc", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261230-3040",
      published: "2026-12-30", captured: "2027-01-01", note: "Read against the original. Comments on ER27-978-000, ER27-965-000 and ER27-977-000 due 5 p.m. Eastern, Jan 20, 2027.",
    },
    gov1229: {
      label: "FERC notice extending time, EL27-27-000", short: "FERC extension notice", org: "FERC",
      tier: "ferc", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261229-3044",
      published: "2026-12-29", captured: "2027-01-01", note: "Read against the original. Moves answers, interventions, comments and protests from Jan 5 to Jan 29, 2027.",
    },
    swepco1229: {
      label: "FERC order on SWEPCO’s demand charges, ER27-369-000, 197 FERC ¶ 61,227", short: "SWEPCO order", org: "FERC",
      tier: "ferc", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261229-3042",
      published: "2026-12-29", captured: "2027-01-01", note: "Read against the original.",
    },
    duke1228: {
      label: "FERC staff letter on the PJM and Duke Energy Carolinas agreement, ER27-317-000 and ER27-558-000", short: "FERC staff letter", org: "FERC",
      tier: "ferc", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261228-3005",
      published: "2026-12-28", captured: "2027-01-01", note: "Read against the original. Response due within 30 days.",
    },
    backstop1231: {
      label: "FERC second notice on the backstop paper hearing, EL26-108-000", short: "FERC suspends backstop briefs", org: "FERC",
      tier: "ferc", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261231-3026",
      published: "2026-12-31", captured: "2027-01-01", note: "Read against the original. Suspends the initial and reply brief deadlines until FERC acts further there and in ER27-454-000.",
    },
    pjmrbp1222: {
      label: "PJM answer to protests, ER27-454-000", short: "PJM backstop answer", org: "PJM Interconnection (filed at FERC, accession 20261222-5135)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261222-5135",
      published: "2026-12-22", captured: "2027-01-01", note: "80 pages, read against the original.",
    },
    elibrary0101: {
      label: "FERC eLibrary docket sheets, read Jan 1", short: "FERC docket sheets", org: "FERC eLibrary",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=EL27-27&sub_docket=000",
      undated: true, captured: "2027-01-01", note: "All 86 baseline sheets read for Dec 22 through Jan 1, some on retry. No row in the baseline was dropped.",
    },
    qtsrd1217: {
      label: "Motion to Intervene and Comments of QTS Data Centers, RD27-3-000", short: "QTS comments", org: "QTS Data Centers (filed at FERC, accession 20261217-5407)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5407",
      published: "2026-12-17", captured: "2026-12-18", note: "Text committed as sources/filings/text/20261217-5407_001.txt.",
    },
    pcrd1217: {
      label: "Comments of Public Citizen, Inc., RD27-3-000", short: "Public Citizen comments", org: "Public Citizen (filed at FERC, accession 20261217-5386)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5386",
      published: "2026-12-17", captured: "2026-12-18", note: "Text committed as sources/filings/text/20261217-5386_001.txt.",
    },
    ecxrd1217: {
      label: "Motion to Intervene and Comments of EdgeConneX, Inc., RD27-3-000", short: "EdgeConneX comments", org: "EdgeConneX (filed at FERC, accession 20261217-5256)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5256",
      published: "2026-12-17", captured: "2026-12-17", note: "Text committed as sources/filings/text/20261217-5256_001.txt and _002.txt.",
    },
    acrerd1217: {
      label: "Comments of Advocates for Consumer Regulated Electricity, RD27-3-000", short: "ACRE comments", org: "Advocates for Consumer Regulated Electricity (filed at FERC, accession 20261217-5210)",
      tier: "secondary", url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261217-5210",
      published: "2026-12-17", captured: "2026-12-17", note: "One page. Text committed as sources/filings/text/20261217-5210_001.txt.",
    },
    fercpr1217: {
      label: "“FERC Chairman Names BAAJA Implementation Advisor”", short: "FERC news release", org: "FERC", tier: "ferc",
      url: "https://www.ferc.gov/news-events/news/ferc-chairman-names-baaja-implementation-advisor", published: "2026-12-17", captured: "2026-12-17",
      note: "Captured in an authenticated browser; the page is Cloudflare-gated for scripts. Span in sources/news-evidence.json.",
    },
    baajaideas1221: {
      label: "FERC’s BAAJA page, “BAAJA Ideas?”", short: "FERC BAAJA page", org: "FERC", tier: "ferc",
      url: "https://www.ferc.gov/baaja", published: "2026-12-21", captured: "2026-12-27",
      note: "Published date is the page’s own “last updated” line. Span in sources/news-evidence.json.",
    },
    sunshine1210: {
      label: "FERC Sunshine Act meeting notice for the Dec 17, 2026 open meeting", short: "FERC Sunshine notice", org: "FERC", tier: "ferc",
      url: "https://www.ferc.gov/sites/default/files/2026-12/CA12-17-026.pdf", published: "2026-12-10", captured: "2026-12-17",
      note: "Five pages; committed as sources/originals/ferc-20261210-sunshine-notice-dec17-meeting.pdf. Item E-1 is the PJM co-location group (EL25-49-003 et al.); no item lists EL26-67 to EL26-72 or the new ER27 dockets. The E-1 order was not posted at about 11:30 a.m. Eastern on Dec 17.",
    },
    pjmstates1216: {
      label: "Complaint of the PJM States, EL27-27-000", short: "PJM States’ complaint", org: "Governors or states of the 13 PJM states, the District of Columbia and the Organization of PJM States", tier: "secondary",
      url: "https://elibrary.ferc.gov/eLibrary/filelist?accession_number=20261216-5179", published: "2026-12-16", captured: "2026-12-17",
      note: "125 pages, read against the original. Complainants: eleven governors, Indiana, Tennessee, D.C., three state agencies and OPSI. The caption leaves the docket blank; eLibrary assigned EL27-27-000. Original in sources/originals.",
      text: "sources/text/abeyance/complaint-el27-27-pjm-states.txt",
    },
    va1216: {
      label: "“Governor Spanberger, Bipartisan State Coalition File Federal Complaint to Reform PJM, Push for Greater Ratepayer Protections”", short: "Gov. Spanberger release", org: "Commonwealth of Virginia, Office of the Governor", tier: "secondary",
      url: "https://www.governor.virginia.gov/newsroom/news-releases/2026/december-releases/name-1131193-en.html", published: "2026-12-16", captured: "2026-12-17",
      note: "Read on the page. Lists four asks: the public interest as PJM’s main driver, a more independent board and staff, faster response, and a meaningful role for states.",
    },
    peskoex1216: {
      label: "Ari Peskoe on the PJM states’ governance complaint (X post, Dec 16, 2026)", org: "Ari Peskoe on X", tier: "secondary",
      url: "https://x.com/AriPeskoe/status/2133266124905341241", published: "2026-12-16", captured: "2026-12-17",
      note: "Confirmed through X’s oEmbed endpoint.",
    },
    dennisx1216: {
      label: "Jeff Dennis thread on the PJM states’ governance complaint (X, Dec 16, 2026)", org: "Jeff Dennis on X", tier: "secondary",
      url: "https://x.com/EnergyLawJeff/status/2133289135657943090", published: "2026-12-16", captured: "2026-12-17",
      note: "Posts 2 and 3 (status 2133289566773936164) confirmed through X’s oEmbed endpoint.",
    },
    rtoi1216gov: {
      label: "“Governors File Complaint on PJM Governance”", short: "RTO Insider", org: "RTO Insider (Devin Leith-Yessian)", tier: "secondary",
      url: "https://www.rtoinsider.com/153513-governors-file-complaint-on-pjm-governance/", published: "2026-12-16", captured: "2026-12-17",
      note: "Trade coverage of the states’ complaint; reporter narration, not quoted on the site.",
    },
    baaja1203: {
      label: "Bipartisan American Affordability and Jobs Act of 2026 (H.R. 2347), Public Law 119-155", short: "BAAJA text", org: "Congress.gov", tier: "secondary",
      url: "https://www.congress.gov/bill/119th-congress/house-bill/2347/text", published: "2026-12-03", captured: "2026-12-17",
      note: "Public Law 119-155, Dec 3, 2026, per Congress.gov. Enrolled text committed as sources/originals/hr2347-baaja-enrolled.pdf (182 pp.): sec. 2107 on pp. 103 to 107, sec. 2116 on p. 124.",
    },
    frank1215: {
      label: "Arushi Sharma Frank on SPP’s Dec 21 date (X post, Dec 15, 2026)", org: "Arushi Sharma Frank on X", tier: "secondary",
      url: "https://x.com/ArushiSF/status/2132874550203338913", published: "2026-12-15", captured: "2026-12-17",
      note: "Text confirmed through X’s oEmbed endpoint.",
    },
    pjmil1217: {
      label: "“PJM’s Adam Keech Outlines Market Reform Road Map”", short: "PJM Inside Lines", org: "PJM Inside Lines", tier: "secondary",
      url: "https://insidelines.pjm.com/pjms-adam-keech-outlines-market-reform-roadmap/", published: "2026-12-17", captured: "2026-12-17",
      note: "Read on the page. Statement by Adam Keech, PJM Senior Vice President, Market Services. The road map itself was not read.",
    },
    pjmil1216: {
      label: "“We Are at a Reliability Crossroads”", short: "PJM Inside Lines", org: "PJM Inside Lines (Mike Bryson)", tier: "secondary",
      url: "https://insidelines.pjm.com/we-are-at-a-reliability-crossroads/", published: "2026-12-16", captured: "2026-12-27",
      note: "Read on the page. By Mike Bryson, PJM Senior Vice President, Operations. Span in sources/news-evidence.json.",
    },
    modo1119: {
      label: "“How five grid operators answered FERC’s large load show cause orders”", short: "Modo Energy", org: "Modo Energy (William Rawlings)", tier: "secondary",
      url: "https://modoenergy.com/research/en/ferc-large-load-show-cause-orders-grid-operator-responses", published: "2026-11-19", captured: "2026-12-27",
      note: "Market data firm’s analysis, read on the page. The hours are its own count from past real-time prices. SPP is not covered. Span in sources/voices-evidence.json.",
    },
    apcbaaja1208: {
      label: "“Changing goal posts: What BAAJA means for pending RTO/ISO large load filings”", short: "Ashurst Perkins Coie", org: "Ashurst Perkins Coie (Jane Rueger, Jessica Lynch and Jacob Neeley)", tier: "secondary",
      url: "https://www.ashurstperkinscoie.com/en/insights/what-baaja-means-for-pending-rto-iso-large-load-filings/", published: "2026-12-08", captured: "2026-12-27",
      note: "Law firm analysis, read on the page. It compares each region’s cost recovery design with section 2107.",
    },
    cgep1211: {
      label: "“Grid operators prioritize affordability in addressing large load growth”", short: "Columbia CGEP", org: "Columbia University Center on Global Energy Policy (Neil Chatterjee with Douglas Arent)", tier: "secondary",
      url: "https://www.energypolicy.columbia.edu/grid-operators-prioritize-affordability-in-addressing-large-load-growth/", published: "2026-12-11", captured: "2026-12-17",
      note: "Q&A in the Energy Explained series, read through a fetch tool (direct download returned HTTP 403).",
    },
  };

  const meta = {
    // The first words on Now, for a reader who has never heard of FERC. The status sentence after it is derived in app.js.
    plainIntro: "On June 18, 2026, FERC, the federal power grid regulator, told the six regional grid operators to explain or fix their rules for connecting data centers and other very large electricity users. A main question is who pays for grid upgrades.",
    title: "FERC Large Load Proceedings",
    subtitle: "From DOE’s §403 ANOPR (RM26-4) to FERC’s June 18, 2026 show cause orders and the filings since",
    items: "Items E-7 to E-12 · Dockets EL26-67-000 to EL26-72-000",
    capture: "2026-06-22",
    discourseCapture: "2026-06-29",
    wave2Capture: "2026-07-28",
    readingLeads: [
      { title: "Who can see the registry?", text: "PJM would publish totals by distributor area where possible. Site-level filings stay subject to confidentiality rules. Ohio’s consumer advocate wants access under those same protections.", href: "reading/compliance-er26-3515-pjm/#read-schedule-11-b-1-b-d-validation-and-access", cite: "ohll1109" },
      { title: "Who pays if a supplier leaves?", text: "PJM proposes that the departing load-serving entity keep its backstop obligation. A later rate filing would set what it owes. The liability can outlast membership.", href: "reading/refiling-er27-454-pjm-backstop/#read-ii-c-who-pays-if-an-entity-leaves-pjm", cite: "pjmrbp1109" },
      { title: "What counts as one site?", text: "PJM’s 50 MW test uses cumulative peak demand. The clean tariff covers affiliated facilities within one mile under the configurations specified in the agreement.", href: "reading/compliance-er26-3515-pjm/#read-raa-article-1-what-counts-as-one-site", cite: "pjmll1109" },
    ],
    stateLead: {
      title: "PJM’s state commissions split differently on the two plans",
      text: "Thirteen commissions backed OPSI’s August comments on the original backstop. West Virginia did not. Eleven backed its September comments on PJM’s registry and curtailment plan, including West Virginia. Kentucky, Ohio and Virginia abstained. Neither tally is a vote on the November filings.",
      sources: ["opsirbp0821", "opsiiras0903"],
    },
    spotlight: {
      title: "What did the grid operators file on Nov 16?",
      answer: "PJM, MISO, CAISO and NYISO each filed large-load tariff rules under section 205 in new dockets, and PJM’s transmission owners filed the cost terms. Each says its filing answers its June order. PJM would study generators and large loads together in one 12-month process. MISO adds a project review with a $250,000 fee. CAISO offers interim service to flexible loads. NYISO offers firm and non-firm withdrawal service. SPP followed with three filings on Nov 18 and 19.",
      links: [
        { label: "PJM", group: "pjm-large-load", doc: "filing-er27-531-pjm-large-loads", source: "pjm1116", page: 1 },
        { label: "PJM transmission owners", group: "pjm-tos-large-load", doc: "filing-er27-520-pjm-tos-large-loads", source: "pjmtos1116", page: 1 },
        { label: "MISO", group: "miso-large-load", doc: "filing-er27-526-miso-large-loads", source: "miso1116", page: 1 },
        { label: "CAISO", group: "caiso-large-load", doc: "filing-er27-506-caiso-large-loads", source: "caiso1116", page: 1 },
        { label: "NYISO", group: "nyiso-large-load", doc: "filing-er27-517-nyiso-large-loads", source: "nyiso1116", page: 1 },
      ],
    },
    // The front page (renderOverview → frontPage). Each quote names its own source, a filing accession with
    // its PDF page or a video id with its timestamp, and tools/verify-quotes.mjs checks it against that
    // source's committed text. Headlines and decks are plain statements of what a filing or notice says.
    front: {
      lead: {
        head: "Data centers ask FERC to reject PJM’s ride-through rules",
        href: "#filings/pjm-large-load",
        deck: "Microsoft and the Data Center Coalition each asked FERC to reject, without prejudice, PJM’s ride-through and operating rules for large computing loads (ER27-522). Comments closed Dec 7.",
        quote: { by: "Data Center Coalition", q: "halting construction of a data center for years at a cost of hundreds of millions or even billions of dollars", acc: "20261207-5273", pg: 4, where: "DCC protest, ER27-522" },
      },
      stories: [
        {
          head: "PJM’s market monitor: the utilities’ cost terms move interconnection costs onto everyone",
          href: "#filings/pjm-tos-large-load",
          deck: "Monitoring Analytics asks FERC to reject the PJM Transmission Owners’ cost-recovery terms (ER27-520). Comments on that filing are due Jan 15.",
          quote: { by: "Independent Market Monitor for PJM", q: "the proposal to shift the payment of generator interconnection costs from the generators and large loads that caused the costs to all PJM customers after 15 years", acc: "20261208-5005", pg: 2, where: "IMM comments, ER27-520" },
        },
        {
          head: "PJM’s backstop orders go to court in two circuits",
          href: "#timeline/at/2026-12-10",
          deck: "Consumer advocates for Maryland, New Jersey and the District of Columbia petitioned the D.C. Circuit on Dec 10. East Kentucky Power Cooperative petitioned the Sixth Circuit on Dec 9.",
          quote: { by: "Maryland, New Jersey and D.C. consumer advocates", q: "the Commission should proceed under 28 U.S.C. § 2112(a)(3) and notify the Judicial Panel on Multidistrict Litigation", acc: "20261210-5297", pg: 1, where: "Transmittal letter, ER26-3380" },
        },
        {
          head: "New England’s consumer advocates protest ISO-NE’s cost agreement",
          href: "#filings/isone-large-load",
          deck: "Massachusetts’ attorney general and the other New England consumer advocates protested the transmission owners’ Large Load Cost Recovery Agreement, the one piece NEPOOL voted down. Comments on ER27-484 closed Dec 4.",
          quote: { by: "New England consumer advocates", q: "fails to protect ratepayers from unjust and unreasonable shifting of Large Load triggered network upgrade interconnection costs to regional ratepayers", acc: "20261204-5233", pg: 7, where: "Joint partial protest, ER27-484" },
        },
      ],
      voices: [
        { who: "rosner", on: "on data centers that aren’t serving critical loads", q: "should probably be turned off before homes, schools, hospitals, and police stations", video: "lC9v-RxvIpY", at: "00:12:53", where: "Nov 19 open meeting" },
        { who: "lacerte", q: "we're going to come out of our large load show cause orders here very shortly", video: "lC9v-RxvIpY", at: "00:26:51", where: "Nov 19 open meeting" },
        { who: "swett", q: "As of this morning, the commission has received 28 pending section 205 proceedings related to those show cause orders.", video: "lC9v-RxvIpY", at: "00:05:10", where: "Nov 19 open meeting" },
      ],
    },
    newsCapture: "2027-01-01",
    // Newest Discourse sweep (themes, media lines, reception, voices). Distinct from newsCapture, the
    // filings and proceedings cutoff, so a commentary-only sweep never overstates when dockets were checked.
    commentaryCapture: "2026-12-17",
    authority: "Federal Power Act § 206 · DOE Organization Act § 403",
    citeRange: "195 FERC ¶ 61,211 to 61,216",
    commissioners: "Laura V. Swett (Chairman) · David Rosner · Lindsay S. See · Judy W. Chang · David LaCerte",
    summary: [
      "On October 23, 2025, the Department of Energy invoked its rarely used § 403 authority to direct FERC to open a rulemaking on connecting large loads (data centers, AI, advanced manufacturing) to the interstate grid (Docket RM26-4-000), and asked for final action by April 30, 2026.",
      "Rather than run a multi-year rulemaking, FERC answered on June 18, 2026 with six tailored § 206 show cause orders, one to each RTO/ISO. Each makes a threshold finding that the region’s tariff may be unjust and unreasonable for lack of clear, consistent large-load rules, then puts the market on a 30/60-day clock to defend the status quo or file a fix across the same five reform categories.",
      "The through-line is cost causation made visible: the large load that triggers a network upgrade should bear its cost and spare ordinary ratepayers, with new transparency into how those costs are identified and allocated. The same morning, FERC issued Item E-2 (EL25-49-002), the order on rehearing that finalizes the rates and terms for the three new transmission services its PJM co-location proceeding created, the same services the six orders extend to every other region.",
      "Where it stands on January 1, 2027: all six respondents have filed tariffs they say answer their orders, each in a new section 205 docket rather than the show cause docket: ISO-NE in ER27-484-000; PJM in ER27-531-000 and ER27-522-000; the PJM Transmission Owners in ER27-520-000; MISO in ER27-526-000 and ER27-527-000; CAISO in ER27-532-000; NYISO in ER27-517-000; and SPP in ER27-559-000, ER27-577-000 and ER27-578-000. Comments have closed on ISO-NE’s filing (Dec 4), PJM’s ride-through filing (Dec 7), NYISO’s and the New York Transmission Owners’ filings (Dec 14), and MISO’s ER27-526, CAISO’s ER27-532 and the California transmission owners’ filings (Dec 16). Answers in SPP’s show cause docket (EL26-68) closed Dec 21. Still due: Jan 5, 2027 on SPP’s three; and Jan 15, 2027 on PJM’s ER27-531, the PJM Transmission Owners’ ER27-520 and MISO’s GRITS (ER27-527). The docket sheets show no FERC ruling on any of these filings through Jan 1. Its Dec 17 open meeting listed the PJM co-location dockets (EL25-49) as item E-1. On Dec 16 the PJM states filed a complaint against PJM’s governance (EL27-27), with comments now due Jan 29, 2027. PJM filed its own governance package on Dec 30 (ER27-978), with comments due Jan 20. BAAJA, a law enacted Dec 3, gives FERC 90 days to revise its transmission pricing policy for data centers.",
      "The Timeline holds the dated record: the August 3 and August 9 answer periods, the August 14 abeyance orders, the August 17 partial co-location compliance, the August 21 governance comments and backstop protests, and everything since. Each entry cites the document it was read from.",
    ],
  };

  const kpis = [
    { value: "6", label: "RTOs / ISOs", sub: "all FERC-jurisdictional grid operators + their TOs" },
    { value: "5", label: "Reform categories", sub: "teed up in each tailored order" },
    // `step` joins the card to the live procedural clock, so these two stop reading as forever-pending.
    { value: "30 days", label: "Informational report", sub: "resource-adequacy plan to serve large loads", deadline: true, step: "report" },
    { value: "60 days", label: "Justify or file", sub: "defend tariffs or propose §206 revisions; all six in abeyance to Nov 16 (SPP Nov 20)", deadline: true, step: "showcause" },
    { value: "> 20 MW", label: "“Large load”", sub: "DOE threshold (per Order No. 2003)" },
    { value: "3,500+", label: "Pages reviewed", sub: "public comments in the RM26-4 docket" },
  ];

  // ---- Track registry (news-tracks-plan.md Part 2) --------------------------------------------
  // Four proceedings and one context lane run beside each other. Before this registry the Timeline was
  // one undifferentiated rail, so an AD26-7 conference and an EL26-67 filing read as the same kind of
  // thing. Every timeline event now carries a required `track`; the registry holds the per-track framing
  // (what it is, why it is separate, its own next date) and every surface that shows an event shows its
  // track. Tests: every event's track resolves here, and every track has at least one event, so no track
  // card ever points at an empty lane.
  //
  //   short      — the pill label on an event row (kept to a docket-length token)
  //   status     — { asOf, line }: what is true as of the last news sweep. Restamped each refresh.
  //   next       — { date, label }: the track's own clock. `date` null for tracks with no dated step.
  //   noDocket   — true only for `context`, which never renders a docket chip or feeds the filing matrix.
  const tracks = {
    sc6: {
      label: "The six-market §206 clock",
      short: "§206",
      venue: "FERC Dockets EL26-67-000 to EL26-72-000",
      what: "Six show cause orders on one 60-day clock. Each RTO or ISO must defend its tariff or file a fix.",
      whySeparate: "This is the main proceeding the site tracks. The other lanes run beside it, each on its own clock.",
      status: {
        asOf: "2027-01-01",
        line: "All six respondents have filed, each in a new section 205 docket: ISO-NE on Nov 13 (ER27-484); on Nov 16 PJM (ER27-531, ER27-522), the PJM Transmission Owners (ER27-520), MISO and its transmission owners (ER27-526, ER27-527), CAISO (ER27-532, refiled from ER27-506) with fifteen California transmission owners, and NYISO (ER27-517) with the New York Transmission Owners and LS Power Grid New York; SPP on Nov 18 and 19 (ER27-559, ER27-577, ER27-578). SPP also filed a response in EL26-68, dated Nov 20 and now on the public sheet. It defends its current charges for co-located load and asks FERC to hold the case until it rules on the three filings, then end it. Comments on that response closed Dec 21. PJM says it “has responded fully to the Large Load Show Cause Order” and asks FERC to close the section 206 side; the others ask much the same. On Dec 1 FERC dropped Valley Electric from EL26-71. Comments have closed on the filings by ISO-NE (Dec 4), NYISO and the New York Transmission Owners (Dec 14), and CAISO and the California transmission owners (Dec 16), and on PJM’s ride-through filing (Dec 7), which Microsoft and the Data Center Coalition asked FERC to reject, and MISO’s ER27-526 (Dec 16). Late December brought answers: generator groups asked FERC to reject ISO-NE’s plan because it makes new large loads bring new supply or accept price-based cutoffs, and MISO’s market monitor backed early non-firm service but said barring those loads from paid demand response “has no reliability or economic basis.” The sheets show no FERC order or notice in any of the six show cause dockets from Dec 13 through Jan 1. Still due: comments on SPP’s three filings on Jan 5, 2027, and on PJM’s ER27-531, the PJM Transmission Owners’ ER27-520 and MISO’s GRITS (ER27-527) on Jan 15, 2027. NERC petitioned Nov 16 for large-load reliability standards (RD27-3), with comments due Dec 17.",
      },
      next: { date: "2027-01-05", label: "Comments due on SPP’s three large-load filings (ER27-559, ER27-577, ER27-578)", dateNote: "FERC’s Dec 1 notices; comments on PJM’s ER27-531 and the PJM Transmission Owners’ ER27-520 follow on Jan 15, 2027" },
      src: ["fercPR", "fercFS", "elibrary0803", "elibrary0809", "elibrary0823", "abeyance0814", "rehearing0921", "rehearing0921x4", "elibrary1008", "pjmto1009", "isone1009", "caisodfp0924", "udive1005", "misolars1002", "llorder1009", "elibrary1020", "appa1028", "pjmmc1028", "pjmmc1105", "pjmrbp1029", "udive1026", "elibrary1030", "elibrary1102", "elibrary1110", "cebadcc1002", "itipjm1105", "pjmceo1105", "isone1113", "cnf1113", "vea1113", "pjmmatrix1029", "misolars1109", "elibrary1115", "esearch1117", "spp1118", "spp1119lshl", "spp1119pals", "cnf1118", "cnf1119", "errata1118", "elibrary1121", "ext1125", "ceaext1124", "pioext1124", "misoext1124", "dccext1125", "caisoltrs1116", "elibrary1128", "ext529", "neca1204", "msft1207", "dcc1207", "elibrary1217", "frank1215", "sunshine1210", "sppresp1120", "elibrary1222", "elibrary0101"],
    },
    e2: {
      label: "PJM co-location: EL25-49",
      short: "EL25-49",
      venue: "FERC Docket EL25-49 (Item E-2, order on rehearing)",
      what: "The PJM co-location proceeding that created the three new transmission services the six orders extend to every other region.",
      whySeparate: "A different docket with its own compliance clock, which has tracked the §206 clock closely: both were reset to Nov 16, 2026 on the same day, by separate FERC actions.",
      status: {
        asOf: "2027-01-01",
        line: "PJM and the PJM Transmission Owners made their co-location compliance filings on Nov 16, inside their §205 filings. PJM’s ER27-531-000 refiles the compliance changes, including a 50 MW cap on netting retail behind-the-meter generation, and PJM moved the same day to withdraw its Aug 17 partial compliance filing. The transmission owners say ER27-520-000 also complies with the co-location order; its rates for the three new services largely repeat the ones FERC approved. Comments on both are due Jan 15, 2027: The fight has also moved to court: Vistra Corp. (Oct 22, Case No. 26-3635) and Exelon Corp. and others (Oct 27) petitioned the U.S. Court of Appeals for the Third Circuit for review of four orders in this proceeding, issued Dec 18, 2025, Feb 20, 2026, June 18, 2026 and Aug 20, 2026. That is known from the docket-sheet descriptions; the petitions were not read. Constellation answered on Nov 24 that FERC should deny the withdrawal and keep the Aug 17 terms on file until it rules on ER27-531, for which PJM asks a March 16, 2027 effective date. PJM’s market monitor asked FERC on Dec 8 to reject the transmission owners’ cost terms in ER27-520. On Dec 17 FERC issued the E-1 order in EL25-49-003 (197 FERC ¶ 61,193). It sustains the April 2026 and June 2026 orders on rehearing with a modified discussion, grants in part the requests to clarify the June order, and finds that PJM’s third compliance filing “complies with the directives of the December 2025 Order and April 2026 Order”, effective April 16, 2026. Citing BAAJA section 2107, FERC says it “will further evaluate the appropriate rates for transmission services in future orders”, including when it rules on the PJM and transmission owner filings that answer the June order.",
      },
      next: { date: "2027-01-15", label: "Comments due on PJM’s ER27-531 and the PJM Transmission Owners’ ER27-520", dateNote: "5 p.m. Eastern, from FERC’s Nov 18 combined notice and errata notice" },
      src: ["e2", "elibrary0803", "elibrary0809", "elibrary0823", "elibrary1008", "pjmto1009", "pjmans1014", "elibrary1020", "elibrary1030", "elibrary1102", "elibrary1115", "pjm1116", "pjmtos1116", "cnf1118", "errata1118", "cegans1124", "imm1208", "sunshine1210", "fercsum1217", "elibrary1217", "e1order1217"],
    },
    gov: {
      label: "PJM governance: AD26-7",
      short: "AD26-7",
      venue: "FERC Dockets AD26-7-000 (Commission-led technical conference), EL27-27-000 (the PJM States’ complaint), and ER27-978-000 and ER27-965-000 (the reform filings)",
      what: "A July 23 conference on who runs PJM: board independence, the stakeholder process, and the states’ role.",
      whySeparate: "Runs outside the §206 clock. Its September deadlines decide who controls PJM’s follow-through filings.",
      aka: "Also referred to in shorthand as the Swett technical conference, after the chairman who convened it.",
      status: {
        asOf: "2027-01-01",
        line: "On Dec 30 PJM filed its members’ governance package (ER27-978) and the PJM Transmission Owners filed matching changes to their agreement with PJM (ER27-965). Each depends on the other, and both ask for a March 31, 2027 start. Comments on both are due Jan 20, 2027. On Dec 16 the governors or states of all 13 PJM states, the District of Columbia and the Organization of PJM States filed a section 206 complaint against PJM’s governance in a new docket, EL27-27-000. It asks FERC to find PJM’s Operating Agreement unjust and unreasonable and inconsistent with Order No. 2000’s independence principle, and to set a replacement. Its preferred remedy makes the stakeholder process advisory, with PJM alone holding section 205 filing rights over the Operating Agreement. It asks FERC to consolidate it with the Members’ package if FERC has not acted on the complaint first. It cites section 2116 of BAAJA, enacted Dec 3, which gives FERC jurisdiction over the corporate governance of a Transmission Organization under sections 205 and 206. Members approved that package’s terms on Sept 30 by 4.231 out of 5, and its tariff language by acclamation on Nov 18, which Pennsylvania Gov. Josh Shapiro condemned the same day. Commissioner LaCerte told Utility Dive in an interview published Nov 11 that PJM has “a stakeholder process there that has been proven to be detrimental to improvements in PJM.” On Dec 29 FERC moved comments on the states’ complaint from Jan 5 to Jan 29, 2027.",
      },
      next: { date: "2027-01-20", label: "Comments due on PJM’s governance package (ER27-978, ER27-965)", dateNote: "FERC’s Dec 30 combined notice; comments on the PJM states’ complaint (EL27-27) follow on Jan 29, 2027" },
      src: ["frAD267", "udgov", "elibrary0803", "elibrary0809", "frgov0804", "elibrary0823", "pjmvote0930", "opsi0929", "elibrary1008", "pjmmc1016", "fr1014", "elibrary1020", "pjmmc1028", "elibrary1030", "elibrary1102", "pjmmc1118", "udive1111", "elibrary1115", "shapiro1118", "elibrary1130", "pjmstates1216", "va1216", "dennisx1216", "peskoex1216", "rtoi1216gov", "baaja1203", "elibrary1217", "cnf1221", "elibrary1222", "pjmgov1230", "pjmtogov1230", "cnf1230", "gov1229", "elibrary0101"],
    },
    rm264: {
      label: "The RM26-4 record",
      short: "RM26-4",
      venue: "FERC Docket RM26-4-000 (the DOE §403 rulemaking)",
      what: "The rulemaking DOE’s §403 directive opened, and the 3,500-plus pages of comment the orders were built on.",
      whySeparate: "Still open. Everything the six orders left unaddressed stays live here, which is what the record-to-rule crosswalk tracks.",
      status: { asOf: "2026-12-19", line: "Open with no dated next step. FERC has issued nothing in the docket since the June 18 orders: through Dec 19 the docket sheet adds only individual and consultant comments and two interventions cross-filed from MISO’s ER27-527. FERC answered the directive with the six §206 orders and has proposed no rule. The record's substance now moves through the regional §205 filings the orders invited; the crosswalk in the ANOPR comments tracks which of the record's issues each order reached." },
      next: { date: null, label: "No dated step" },
      src: ["fercRM264", "elibraryRM264sheet", "doe403"],
    },
    context: {
      label: "Market context",
      short: "context",
      venue: null,
      noDocket: true,
      what: "Auction results and market events that set the stakes for the filings, from outside any of the dockets.",
      whySeparate: "Mostly auction results and market events, kept in their own lane so the rail never reads an auction result as a docket event. PJM's backstop procurement (ER26-3380 and EL26-108) sits here too: it is a PJM market mechanism, not part of the large-load show cause clock, and its events name their docket.",
      status: { asOf: "2027-01-01", line: "BAAJA became law on Dec 3 as Public Law 119-155. Its section 2107 gives FERC 90 days, to about March 3, 2027, to revise its 1994 transmission pricing policy so data centers pay embedded plus incremental transmission cost, and to propose a rule. PJM held its 2029/30 capacity auction in December over requests from eight consumer advocate offices and PJM’s Market Monitor to postpone it and take forecast data center load out. The results, posted Dec 22, cleared every zone at the $337.83/MW-day cap and fell 16,313 MW short of the reliability requirement. FERC has not ruled on the advocates’ complaint (EL27-21) through Jan 1. PJM is considering a delay to the May auction for 2030/31. On Dec 17 PJM published a road map to redesign its capacity market. PJM’s refiled backstop plan is pending in ER27-454-000, where comments closed Nov 30. The Ohio Consumers’ Counsel asked FERC to reject it or set it for hearing, and generators and utilities protested parts of it; Constellation called the roughly $4.7 billion of load-serving entity collateral too large. On Nov 30 FERC also deemed the rehearing requests of the Sep 29 backstop order denied by operation of law, with an order on them to follow. Two requests on the Oct 9 registry order are pending in ER26-3515-001: Ohio’s Consumers’ Counsel wants access to confidential registry data, and the PJM Industrial Customer Coalition and Steel Producers want limits on who sees it. In Exelon’s capacity-auction complaint (EL27-11), PJM asked FERC on Dec 21 to dismiss the case and said it will file its own changes in 2027; generators asked FERC to reject the complaint, and New Jersey’s utility board and several consumer advocates backed all or part of it. Pennsylvania’s consumer advocate says the May 2027 auction cannot go ahead without a price cap. In MISO’s joint-study docket (ER27-25), after more filings asking FERC to reject the plan and a second MISO answer, FERC staff found the filing deficient on Nov 30. MISO has 60 days to answer, and its answer sets a new filing date. On Dec 31 FERC suspended the Jan 11 and Jan 26, 2027 briefs in the backstop paper hearing until it acts further there and on ER27-454. PJM asks for a ruling on ER27-454 by Jan 29 so the procurement can start March 1. On Dec 29 FERC suspended SWEPCO’s new wholesale demand charge (ER27-369) to June 1, 2027 and sent it to a settlement judge. The backstop orders are now in court: East Kentucky Power Cooperative petitioned the Sixth Circuit on Dec 9 and the Maryland, New Jersey and D.C. consumer advocates the D.C. Circuit on Dec 10. On Dec 10 FERC also let rehearing of the Oct 9 registry order be deemed denied, with an order to follow." },
      next: { date: "2027-01-08", label: "Comments due on MISO’s reliability answer (ER26-3650-001) and PSE&G’s first data center agreement (ER27-868)", dateNote: "FERC’s Dec 18 combined notice; FERC’s 90 days under BAAJA section 2107 run to about March 3, 2027" },
      src: ["pjmbra", "udbackstop", "elibrary0809", "elibrary0823", "backstop0929", "doe1007", "elibrary1008", "llorder1009", "udive1012", "appa1013", "pjmmc1022", "udive1008", "frEL26108", "pjmil0930", "pjmabey1012", "fercnotice1016", "elibrary1020", "fercnotice1023", "pjmrbp1029", "pjmil1029", "jcareh1029", "toreh1029", "udive1026", "misolars1002", "elibrary1030", "cnf1102", "pjmreg1028", "ad268notice1015", "pjmpilong1021", "elibrary1102", "pjmll1109", "ohll1109", "cnf1110", "pjmrbp1109", "pjmwd1112", "pjmicc1109", "fercnotice1113", "exelonans1109", "misoca1112", "mdopc1118", "udive1119", "acpans1124", "ejreply1125", "misoans1125", "jcacourt1210", "rehden1210", "jcacomplaint1127", "jcanotice1203", "elibrary1213", "baaja1203", "fercpr1217", "pjmil1217", "elibrary1217", "pjmjca1217", "p3epsa1217", "duqjca1217", "elibrary1217pm", "immjca1217", "elibrary1218pm", "pjmexelon1221", "immexelon1221", "p3epsa1221", "talen1221", "ceg1221", "vistra1221", "nrg1221", "aeu1221", "njbpu1221", "jca1221", "paoca1221", "elibrary1222", "pjmbra2930", "pjmpr1222", "cnf1218", "backstop1231", "pjmrbp1222", "swepco1229", "pseg1230", "duke1228", "elibrary0101"],
    },
  };

  /* ---------------------------------------------------------------- TAB 1 */
  const timeline = [{"date":"Oct 23, 2025","iso":"2025-10-23","kind":"doe","track":"rm264","title":"DOE issues a § 403 directive + enclosed ANOPR","src":["doe403","fercRM264"]},{"date":"Oct 23, 2025","iso":"2025-10-23b","kind":"doe","track":"rm264","title":"Fourteen ANOPR principles define the reform menu","src":["doe403"]},{"date":"Late 2025 to Jan 2026","iso":"2026-01-13","kind":"milestone","track":"rm264","title":"FERC opens RM26-4-000, takes comment, extends the period","src":["fercRM264","fercPR"]},{"date":"Dec 2025 to Jun 2026","iso":"2025-12-18","kind":"milestone","track":"e2","title":"Track record builds: PJM co-location order + SPP HILL/HILLGA","src":["e7","e9","fercPR"]},{"date":"May 18, 2026","iso":"2026-05-18","kind":"ferc","track":"gov","title":"FERC notices a technical conference on PJM governance (AD26-7-000)","src":["frAD267","frAD267s3"]},{"date":"Jun 18, 2026","iso":"2026-06-18","kind":"ferc","track":"sc6","title":"FERC issues six tailored § 206 show cause orders (E-7 to E-12)","src":["e7","e8","e9","e10","e11","e12"]},{"date":"Jun 29, 2026","iso":"2026-06-29","kind":"milestone","track":"sc6","title":"ISO-NE signals it will ask to pause its clock","src":["isonews0629"]},{"date":"Jul 9, 2026","iso":"2026-07-09","kind":"milestone","track":"gov","title":"A commissioner says the quiet part two weeks before the conference","src":["udlacerte"]},{"date":"Jul 14, 2026","iso":"2026-07-14","kind":"milestone","track":"context","title":"PJM’s capacity auction clears at the cap and falls short of its reserve target","src":["pjmbra"]},{"date":"Jul 17, 2026","iso":"2026-07-17","kind":"milestone","track":"sc6","title":"State consumer advocates seek rehearing of the PJM order","src":["mdopc0717","udadvocates0721","rehearing0921"]},{"date":"≈ Jul 18, 2026","iso":"2026-07-18","kind":"deadline","track":"sc6","title":"30-day informational report due","src":["fercFS","fercPR","natlaw"]},{"date":"Jul 20, 2026","iso":"2026-07-20","kind":"milestone","track":"sc6","title":"ISO-NE files its 30-day generation-adequacy report","src":["isonews0721","elibrary0803"]},{"date":"Jul 20, 2026","iso":"2026-07-20b","kind":"milestone","track":"sc6","title":"PJM's Transmission Owners and Exelon/FirstEnergy seek rehearing of the PJM order","src":["elibrary0809","elibrary1008","rehearing0921"]},{"date":"Jul 20, 2026","iso":"2026-07-20c","kind":"milestone","track":"e2","title":"The same Transmission Owners seek rehearing of the E-2 co-location order","src":["elibrary0809"]},{"date":"Jul 23, 2026","iso":"2026-07-23","kind":"ferc","track":"gov","title":"FERC holds the PJM governance conference and sets a September deadline","src":["udgov","frAD267","ee0724"]},{"date":"Jul 27, 2026","iso":"2026-07-27","kind":"milestone","track":"context","title":"Nine members of Congress tell FERC the orders are right and not enough","src":["mdcong","mdopc"]},{"date":"Jul 28, 2026","iso":"2026-07-28","kind":"milestone","track":"sc6","title":"PJM and its Transmission Owners request abeyance five days early","src":["elibrary0803"]},{"date":"Jul 28, 2026","iso":"2026-07-28b","kind":"milestone","track":"e2","title":"PJM separately seeks more time on its co-location compliance filing","src":["elibrary0803","e2"]},{"date":"Jul 30, 2026","iso":"2026-07-30","kind":"ferc","track":"gov","title":"FERC opens the post-conference comment period on PJM governance","src":["elibrary0803","frgov0804"]},{"date":"Jul 31, 2026","iso":"2026-07-31","kind":"milestone","track":"context","title":"PJM files its backstop capacity auction plan at FERC","src":["udbackstop","elibrary0809","pjmbra"]},{"date":"Aug 3, 2026","iso":"2026-08-03","kind":"milestone","track":"sc6","title":"Every one of the six dockets now carries an abeyance motion","src":["elibrary0803","elibrary0809"]},{"date":"Aug 7, 2026","iso":"2026-08-07","kind":"milestone","track":"sc6","title":"American Municipal Power is the first party to oppose an abeyance motion","src":["elibrary0809"]},{"date":"Aug 10 to 14, 2026","iso":"2026-08-10","kind":"milestone","track":"sc6","title":"Outsiders start commenting on the 30-day resource-adequacy reports","src":["elibrary0823"]},{"date":"Jul 7 to Aug 10, 2026","iso":"2026-08-10b","kind":"milestone","track":"context","title":"Two states do the thing the orders are arguing about, while the federal clock runs out","src":["njgov","vagov","mdcong"]},{"date":"Aug 12, 2026","iso":"2026-08-12","kind":"milestone","track":"sc6","title":"One respondent actually answers the show cause order","src":["elibrary0823"]},{"date":"Aug 12, 2026","iso":"2026-08-12b","kind":"milestone","track":"sc6","title":"CAISO posts the straw proposal it will build its filing on","src":["caisostraw"]},{"date":"Aug 13, 2026","iso":"2026-08-13","kind":"ferc","track":"sc6","title":"Errata quietly shrink who has to answer","src":["elibrary0823"]},{"date":"Aug 14, 2026","iso":"2026-08-14","kind":"ferc","track":"sc6","title":"FERC stops all six clocks three days before the deadline","src":["abeyance0814","elibrary0823"]},{"date":"Aug 14, 2026","iso":"2026-08-14b","kind":"ferc","track":"sc6","title":"MISO's pause is granted over the record's only opposition","src":["abeyance0814"]},{"date":"Aug 14, 2026","iso":"2026-08-14c","kind":"ferc","track":"sc6","title":"CAISO's order also lets two respondents out entirely","src":["abeyance0814"]},{"date":"Aug 14, 2026","iso":"2026-08-14d","kind":"ferc","track":"e2","title":"The co-location compliance deadline moves to the same date","src":["elibrary0823"]},{"date":"Aug 14, 2026, resolved","iso":"2026-08-14e","kind":"milestone","track":"sc6","title":"The safety valve turned out to be the whole story","src":["e11","e12","substack","natlaw","abeyance0814"]},{"date":"Aug 17, 2026","iso":"2026-08-17","kind":"milestone","track":"sc6","title":"The 60-day deadline passes with the window closed","src":["e7","e12","natlaw","abeyance0814","elibrary0823"]},{"date":"Aug 17, 2026","iso":"2026-08-17b","kind":"milestone","track":"e2","title":"PJM files partial co-location compliance anyway, and dates one service to 2028","src":["elibrary0823"]},{"date":"Aug 21, 2026","iso":"2026-08-21","kind":"milestone","track":"gov","title":"The governance docket fills in a single day","src":["elibrary0823"]},{"date":"Aug 21, 2026","iso":"2026-08-21b","kind":"milestone","track":"context","title":"PJM's backstop auction draws protests, including from its own transmission owners","src":["elibrary0823"]},{"date":"Sep 1, 2026","iso":"2026-09-01","kind":"milestone","track":"gov","title":"FERC's mediators open confidential talks on PJM governance","src":["pjmvote0930"]},{"date":"Sep 10, 2026","iso":"2026-09-10","kind":"milestone","track":"sc6","title":"PJM proposes ride-through standards for large loads, for a November filing","src":["pjmil0910","e7"]},{"date":"Sep 21, 2026","iso":"2026-09-21","kind":"ferc","track":"sc6","title":"FERC dismisses every rehearing request against the PJM show cause order","src":["rehearing0921","rehearing0921x4","elibrary1008"]},{"date":"Sep 29, 2026","iso":"2026-09-29","kind":"ferc","track":"context","title":"FERC accepts PJM's backstop procurement, then suspends it to February","src":["backstop0929","elibrary1008"]},{"date":"Sep 30, 2026","iso":"2026-09-30","kind":"milestone","track":"gov","title":"PJM's Members vote through their own governance term sheet, and the states object","src":["pjmvote0930","opsi0929"]},{"date":"Oct 2, 2026","iso":"2026-10-02","kind":"milestone","track":"sc6","title":"Large energy buyers and data centers ask PJM's Board to narrow its show cause answer","src":["cebadcc1002","pjmans1014"]},{"date":"Oct 7, 2026","iso":"2026-10-07","kind":"doe","track":"context","title":"The Department of Energy intervenes to back FERC's backstop order","src":["doe1007","elibrary1008"]},{"date":"Oct 8, 2026","iso":"2026-10-08","kind":"milestone","track":"sc6","title":"Eight weeks into abeyance, the six show cause dockets are nearly empty","src":["elibrary1008"]},{"date":"Oct 9, 2026","iso":"2026-10-09","kind":"ferc","track":"context","title":"FERC keeps PJM's 50 MW definition and registry, rejects the curtail-first service around them","src":["llorder1009","udive1012","appa1013"]},{"date":"Oct 9, 2026","iso":"2026-10-09b","kind":"milestone","track":"sc6","title":"Two respondents put their Nov 16 §205 commitments in writing","src":["pjmto1009","isone1009","caisodfp0924","udive1005","misolars1002","e12"]},{"date":"Oct 9, 2026","iso":"2026-10-09c","kind":"ferc","track":"context","title":"FERC accepts Duke Energy Carolinas' large-load terms for a utility outside the RTOs","src":["dukeorder1009","udduke1013"]},{"date":"Oct 9, 2026","iso":"2026-10-09d","kind":"ferc","track":"context","title":"FERC finds MISO's zero-injection agreement filing deficient","src":["elibrary1030"]},{"date":"Oct 12, 2026","iso":"2026-10-12","kind":"milestone","track":"context","title":"PJM asks FERC to pause the backstop paper hearing and names Oct 29 for its refiling","src":["pjmabey1012","pjmmc1022","udive1008","backstop0929","elibrary1020"]},{"date":"Oct 12, 2026","iso":"2026-10-12b","kind":"milestone","track":"context","title":"Another DOE emergency order lets PJM call on data-center backup generators","src":["pjmreg1028"]},{"date":"Oct 15, 2026","iso":"2026-10-15","kind":"milestone","track":"e2","title":"PJM answers the protests of its co-location compliance filing, and asks FERC to wait for November","src":["pjmans1014","elibrary1020"]},{"date":"Oct 16, 2026","iso":"2026-10-16","kind":"milestone","track":"gov","title":"PJM walks members through the tariff redlines for the Members' governance sheet","src":["pjmmc1016","pjmvote0930","opsi0929"]},{"date":"Oct 16, 2026","iso":"2026-10-16b","kind":"ferc","track":"context","title":"FERC sets a five-day answer period on PJM's backstop abeyance motion","src":["fercnotice1016","pjmabey1012","elibrary1020"]},{"date":"Oct 19, 2026","iso":"2026-10-19","kind":"milestone","track":"sc6","title":"Window check: what this sweep could and could not see","src":["llorder1009","pjmto1009","isone1009","pjmmc1022","pjmmc1016","fr1014"]},{"date":"Oct 20, 2026","iso":"2026-10-20","kind":"milestone","track":"sc6","title":"Window check: the docket sheets, read, and quiet","src":["elibrary1020"]},{"date":"Oct 21, 2026","iso":"2026-10-21","kind":"milestone","track":"context","title":"The answer period on PJM's backstop abeyance motion closes with one answer on file","src":["fercnotice1016","fercnotice1023","elibrary1030"]},{"date":"Oct 21, 2026","iso":"2026-10-21b","kind":"milestone","track":"context","title":"The President says large data centers are “mandated” to make their own electricity","src":["bisnow1021","vanhollenx1021"]},{"date":"Oct 21, 2026","iso":"2026-10-21c","kind":"milestone","track":"context","title":"FERC's reliability conference opens on large loads, and PJM ties them to its emergency requests","src":["ad268notice1015","pjmpilong1021","pjmreg1028"]},{"date":"Oct 21, 2026","iso":"2026-10-21d","kind":"milestone","track":"context","title":"NERC asks FERC to let it register large data centers","doc":"nerc-computational-load/rec-20261021-5204","src":["nercrop1021"]},{"date":"Oct 22, 2026","iso":"2026-10-22","kind":"milestone","track":"context","title":"PJM consults its Members Committee and the transmission owners on the backstop refiling","src":["pjmrbp1029","pjmil1029","pjmmc1022"]},{"date":"Oct 22 to 27, 2026","iso":"2026-10-22b","kind":"milestone","track":"e2","title":"Vistra and Exelon take the co-location orders to the Third Circuit","src":["elibrary1030","e2"]},{"date":"Oct 23, 2026","iso":"2026-10-23","kind":"ferc","track":"context","title":"FERC moves the backstop briefs to January rather than ruling on the abeyance motion","src":["fercnotice1023","elibrary1030"]},{"date":"Oct 23, 2026","iso":"2026-10-23b","kind":"milestone","track":"context","title":"MISO's LARS draws a split record on its comment date","src":["udive1026","elibrary1030","misolars1002"]},{"date":"Oct 28, 2026","iso":"2026-10-28","kind":"milestone","track":"sc6","title":"CAISO's Board advances its large-load proposal; PJM's Members Committee holds no large-load vote","src":["appa1028","pjmmc1028","pjmmc1105","abeyance0814"]},{"date":"Oct 29, 2026","iso":"2026-10-29","kind":"milestone","track":"context","title":"PJM refiles the backstop in a new docket, ER27-330","src":["pjmrbp1029","pjmil1029","backstop0929","elibrary1030"]},{"date":"Oct 29, 2026","iso":"2026-10-29b","kind":"milestone","track":"context","title":"Seven parties ask FERC to rehear or clarify the backstop order","src":["jcareh1029","toreh1029","elibrary1030","backstop0929"]},{"date":"Oct 30, 2026","iso":"2026-10-30","kind":"milestone","track":"sc6","title":"Window check: two weeks from Nov 16, no show cause filing yet","src":["elibrary1030","misolars1002"]},{"date":"Nov 2, 2026","iso":"2026-11-02","kind":"milestone","track":"sc6","title":"Window check: two weeks out, the show cause dockets are still empty","src":["elibrary1102","cnf1102","cebadcc1002","pjmreg1028","pjmpilong1021","bisnow1021"]},{"date":"Nov 3, 2026","iso":"2026-11-03","kind":"milestone","track":"context","title":"Exelon asks FERC to replace PJM's three-year-forward capacity auction with a prompt one","src":["exelon1103","elibrary1109"]},{"date":"Nov 5, 2026","iso":"2026-11-05","kind":"milestone","track":"sc6","title":"PJM's special Members Committee on the show cause filings: window closed, outcome not posted","src":["pjmmc1105","pjmrbp1029","elibrary1109","pjmceo1105"]},{"date":"Nov 5, 2026","iso":"2026-11-05b","kind":"milestone","track":"sc6","title":"PJM’s chief executive tells four trade groups the proposal is still being written","src":["pjmceo1105","pjmmc1105"]},{"date":"Nov 5, 2026","iso":"2026-11-05c","kind":"milestone","track":"sc6","title":"The technology industry asks PJM not to write one set of interconnection rules for every customer","src":["itipjm1105"]},{"date":"Nov 9, 2026","iso":"2026-11-09","kind":"milestone","track":"context","title":"PJM files the Large Load registry; Ohio seeks access for consumer advocates","src":["pjmll1109","ohll1109","llorder1009"]},{"date":"Nov 9, 2026","iso":"2026-11-09b","kind":"milestone","track":"sc6","title":"Nov 9 window check: no new respondent answer","src":["elibrary1109"]},{"date":"Nov 9, 2026","iso":"2026-11-09c","kind":"milestone","track":"context","title":"PJM refiles its backstop proposal to correct the §205 filing code","src":["pjmrbp1109"]},{"date":"Nov 9, 2026","iso":"2026-11-09d","kind":"milestone","track":"sc6","title":"MISO answers protests over studying large loads and generation together","src":["misolars1109","misolars1002"]},{"date":"Nov 9, 2026","iso":"2026-11-09e","kind":"milestone","track":"context","title":"Industrial customers ask FERC to limit who sees PJM’s Large Load registry","doc":"pjm-large-load-definition/request-er26-3515-pjmicc-clarification","src":["pjmicc1109","llorder1009"]},{"date":"Nov 10, 2026","iso":"2026-11-10","kind":"milestone","track":"context","title":"FERC sets Nov 30 comment date for PJM’s registry and backstop filings","src":["cnf1110"]},{"date":"Nov 10, 2026","iso":"2026-11-10b","kind":"milestone","track":"sc6","title":"Rep. Victoria Spartz asks federal agencies to condition discretionary approvals","src":["spartz1110"]},{"date":"Nov 10, 2026","iso":"2026-11-10c","kind":"milestone","track":"sc6","title":"SPP corrects the Upper Missouri rate sheet","src":["spp1110"]},{"date":"Nov 11, 2026","iso":"2026-11-11","kind":"milestone","track":"gov","title":"LaCerte says PJM’s stakeholder process has been “detrimental to improvements”","src":["udive1111"]},{"date":"Nov 12, 2026","iso":"2026-11-12","kind":"milestone","track":"context","title":"PJM moves to withdraw its miscoded October backstop filing","doc":"pjm-backstop/motion-er27-330-pjm-withdraw","src":["pjmwd1112","pjmrbp1109","cnf1110"]},{"date":"Nov 12, 2026","iso":"2026-11-12b","kind":"milestone","track":"sc6","title":"Six consumer advocates ask FERC to put conditions on MISO’s joint-study plan","doc":"miso-lars/answer-er27-25-consumer-advocates","src":["misoca1112","misolars1002"]},{"date":"Nov 13, 2026","iso":"2026-11-13","kind":"milestone","track":"sc6","title":"ISO-NE files its large-load tariff and asks FERC to end the show cause case","doc":"isone-large-load/filing-er27-484-isone-large-loads","src":["isone1113","cnf1113","epsa1113","isone1009"]},{"date":"Nov 13, 2026","iso":"2026-11-13b","kind":"milestone","track":"sc6","title":"Valley Electric asks to be dropped from CAISO’s show cause order","doc":"sc-caiso/motion-el26-71-valley-electric-rescind","src":["vea1113","abeyance0814"]},{"date":"Nov 13, 2026","iso":"2026-11-13c","kind":"milestone","track":"context","title":"FERC gives PJM until Dec 21 to answer Exelon’s capacity-auction complaint","doc":"exelon-prompt-auction/notice-el27-11-comment-period","src":["fercnotice1113","exelonans1109","exelon1103"]},{"date":"Nov 16, 2026","iso":"2026-11-16","kind":"milestone","track":"context","title":"Commissioner See: PJM’s demand growth is not a normal spike","src":["udsee1116"]},{"date":"Nov 16, 2026","iso":"2026-11-16","kind":"deadline","track":"sc6","title":"The rescheduled deadline, and the filing most respondents say they will make instead","src":["abeyance0814","e7","elibrary0823","appa1028","pjmmc1105","isone1113"]},{"date":"Nov 16, 2026","iso":"2026-11-16b","kind":"milestone","track":"sc6","title":"The PJM Transmission Owners file their large-load tariff revisions","doc":"pjm-tos-large-load/filing-er27-520-pjm-tos-large-loads","src":["pjmtos1116","elibrary1117"]},{"date":"Nov 16, 2026","iso":"2026-11-16c","kind":"milestone","track":"sc6","title":"PJM files its large-load reforms and ride-through rules","doc":"pjm-large-load/filing-er27-531-pjm-large-loads","src":["esearch1117"]},{"date":"Nov 16, 2026","iso":"2026-11-16d","kind":"milestone","track":"sc6","title":"MISO, CAISO and NYISO file their large-load tariff revisions","doc":"miso-large-load/filing-er27-526-miso-large-loads","src":["esearch1117"]},{"date":"Nov 17, 2026","iso":"2026-11-17","kind":"milestone","track":"context","title":"NERC files five reliability standards for computational load","doc":"nerc-computational-load/rec-20261117-5143","src":["nercstd1117","cnf1117rd"]},{"date":"Nov 18, 2026","iso":"2026-11-18","kind":"milestone","track":"gov","title":"PJM’s Members vote for the governance revisions","src":["pjmmc1118","shapiro1118"]},{"date":"Nov 18, 2026","iso":"2026-11-18b","kind":"milestone","track":"context","title":"Consumer advocates ask PJM to postpone the December capacity auction","src":["jcaletter1118","mdopc1118","udive1119"]},{"date":"Nov 18, 2026","iso":"2026-11-18c","kind":"milestone","track":"sc6","title":"CAISO moves to withdraw its first filing and keep only ER27-532","doc":"caiso-large-load/rec-20261118-5188","src":["caisowd1118","caisoamd1118","cnf1118"]},{"date":"Nov 19, 2026","iso":"2026-11-19","kind":"milestone","track":"sc6","title":"SPP files its large-load reforms in three new dockets","doc":"spp-large-load/rec-20261118-5252","src":["spp1118","spp1119lshl","spp1119pals","cnf1119","cnf1120"]},{"date":"Nov 19, 2026","iso":"2026-11-19b","kind":"milestone","track":"context","title":"The Senate passes a permitting bill that would make data centers pay their grid costs","src":["heinrich1119","nypost1130"]},{"date":"Nov 20, 2026","iso":"2026-11-20","kind":"milestone","track":"context","title":"Data center groups contest NERC’s authority to register them","doc":"nerc-computational-load/rec-20261120-5383","src":["dccnerc1120","ecanerc1120","ecxnerc1120","qtsnerc1120","pjmnerc1120","appanerc1120","elconnerc1120"]},{"date":"Nov 23, 2026","iso":"2026-11-23","kind":"milestone","track":"context","title":"MISO answers the deficiency letter on its zero-injection agreement","doc":"miso-zgia/rec-20261123-5262","src":["misozgia1123"]},{"date":"Nov 24, 2026","iso":"2026-11-24","kind":"milestone","track":"sc6","title":"Motions ask FERC for more time on the ISO-NE, MISO and SPP filings","doc":"sc-spp/rec-20261124-5265","src":["ceaext1124","pioext1124","misoext1124","epsa1124","dccext1125","antora1125","elibrary1128"]},{"date":"Nov 24, 2026","iso":"2026-11-24b","kind":"milestone","track":"e2","title":"Constellation opposes PJM’s withdrawal of its interim co-location terms","doc":"pjm-colocation/rec-20261124-5244","src":["cegans1124"]},{"date":"Nov 24, 2026","iso":"2026-11-24c","kind":"milestone","track":"context","title":"A Wyoming utility files Microsoft’s data center agreements at FERC to be safe","doc":"cheyenne-load-agreements/rec-20261124-5256","src":["cheyenne1124"]},{"date":"Nov 25, 2026","iso":"2026-11-25","kind":"ferc","track":"sc6","title":"FERC grants nine more days on the California utilities’ filings","doc":"caiso-large-load/rec-20261125-3002","src":["ext1125","ceg1119","cnf1118"]},{"date":"Nov 25, 2026","iso":"2026-11-25b","kind":"milestone","track":"context","title":"Late answers on MISO’s joint study ask FERC to reject it","doc":"miso-lars/rec-20261125-5114","src":["misolars1002","acpans1124","ejreply1125","misoans1125"]},{"date":"Nov 25, 2026","iso":"2026-11-25c","kind":"milestone","track":"context","title":"PJM’s Board declines to seek a delay of the December capacity auction","src":["pjmboard1125","jcaletter1118"]},{"date":"Nov 30, 2026","iso":"2026-11-30","kind":"milestone","track":"context","title":"Comments close on PJM’s backstop refiling and registry compliance filing","doc":"pjm-backstop/rec-20261130-5343","src":["pjmrbp1029","cnf1102","cnf1110","pjmrbp1109","elibrary1130","elibrary1203"]},{"date":"Nov 30, 2026","iso":"2026-11-30b","kind":"ferc","track":"context","title":"FERC staff find MISO’s joint-study filing deficient","doc":"miso-lars/rec-20261130-3027","src":["lars1130","misolars1002"]},{"date":"Nov 30, 2026","iso":"2026-11-30c","kind":"ferc","track":"context","title":"Backstop rehearing requests are deemed denied, with an order to follow","doc":"pjm-backstop-rehearing/rec-20261130-3007","src":["rehden1130","backstop0929","jcareh1029","toreh1029"]},{"date":"Nov 30, 2026","iso":"2026-11-30d","kind":"milestone","track":"context","title":"Jeffries says most House Democrats have concerns about the Senate permitting bill","src":["nypost1130"]},{"date":"Dec 1, 2026","iso":"2026-12-01","kind":"ferc","track":"sc6","title":"FERC drops Valley Electric from CAISO’s show cause order","doc":"sc-caiso/rec-20261201-3037","src":["vearesc1201","vea1113"]},{"date":"Dec 3, 2026","iso":"2026-12-03","kind":"milestone","track":"context","title":"BAAJA becomes law, with a 90-day order to FERC on data center transmission pricing","doc":"baaja/hr2347-baaja-enrolled","src":["baaja1203","fercpr1217","apcbaaja1208"]},{"date":"Dec 4, 2026","iso":"2026-12-04","kind":"milestone","track":"sc6","title":"Comments close on ISO-NE’s large-load filing; consumer advocates protest the cost agreement","doc":"isone-large-load/filing-er27-484-isone-large-loads","src":["cnf1113","isone1113","pioext1124","isoneden1201","neca1204"]},{"date":"Dec 4, 2026","iso":"2026-12-04b","kind":"milestone","track":"e2","title":"PJM’s transmission owners add two omitted fee provisions to their large-load filing","doc":"pjm-tos-large-load/rec-20261204-5136","src":["pjmtos1204","cnf1204","errata1215"]},{"date":"Dec 7, 2026","iso":"2026-12-07","kind":"milestone","track":"e2","title":"Comments close on PJM’s ride-through filing; Microsoft and the Data Center Coalition ask FERC to reject it","src":["msft1207","dcc1207","ext529","cnf1116","cnf1118","errata1118","ceg1119","ext1125","misoext1124","misoext1201","scemot1201","shorten1202","nyisoext1202","ext1204","den1204"]},{"date":"Dec 8, 2026","iso":"2026-12-08","kind":"milestone","track":"e2","title":"PJM’s market monitor asks FERC to reject the transmission owners’ cost terms","src":["imm1208"]},{"date":"Dec 9, 2026","iso":"2026-12-09","kind":"milestone","track":"context","title":"PJM’s capacity auction for 2029/30 window opens","src":["jcaletter1118","pjmboard1125"]},{"date":"Dec 10, 2026","iso":"2026-12-10","kind":"milestone","track":"context","title":"The backstop orders go to court in two circuits","src":["jcacourt1210","rehden1130"]},{"date":"Dec 10, 2026","iso":"2026-12-10b","kind":"ferc","track":"context","title":"Rehearing of the registry order is deemed denied, with an order to follow","src":["rehden1210"]},{"date":"Dec 14, 2026","iso":"2026-12-14","kind":"milestone","track":"sc6","title":"Comments close on NYISO’s and the New York Transmission Owners’ large-load filings","src":["errata1118","ext529","elibrary1217"]},{"date":"Dec 14, 2026","iso":"2026-12-14b","kind":"milestone","track":"sc6","title":"ATC answers FERC staff and lowers its large-load threshold to 50 MW","doc":"atc-large-load/rec-20261214-5330","src":["atc1214","cnf1215"]},{"date":"Dec 14, 2026","iso":"2026-12-14c","kind":"milestone","track":"sc6","title":"New York’s transmission owners move their large-load effective date to April 1","doc":"nyiso-large-load/rec-20261214-5309","src":["nyto1214","cnf1214","errata1218"]},{"date":"Dec 15, 2026","iso":"2026-12-15","kind":"milestone","track":"sc6","title":"SPP proposes charges for conditional large loads that ignore curtailment instructions","doc":"spp-large-load/rec-20261215-5232","src":["spp815","cnf1215"]},{"date":"Dec 16, 2026","iso":"2026-12-16","kind":"milestone","track":"sc6","title":"Comments close on MISO’s, CAISO’s and the California owners’ filings as the show cause answer date passes","src":["e7","abeyance0814","elibrary1217"]},{"date":"Dec 16, 2026","iso":"2026-12-16b","kind":"milestone","track":"gov","title":"The PJM states file a complaint asking FERC to rework PJM’s governance (EL27-27)","doc":"pjm-governance/complaint-el27-27-pjm-states","src":["pjmstates1216","va1216","dennisx1216","rtoi1216gov","baaja1203"]},{"date":"Dec 16, 2026","iso":"2026-12-16c","kind":"milestone","track":"context","title":"PJM warns that controlled outages could come as early as summer 2027","src":["pjmil1216"]},{"date":"Dec 17, 2026","iso":"2026-12-17","kind":"milestone","track":"context","title":"Comments close on NERC’s computational load standards","doc":"nerc-computational-load/rec-20261117-3139","src":["cnf1117rd","nercstd1117","ecxrd1217","acrerd1217","qtsrd1217","pcrd1217","elibrary1217pm"]},{"date":"Dec 17, 2026","iso":"2026-12-17b","kind":"milestone","track":"e2","title":"FERC votes item E-1 and accepts PJM’s third co-location compliance filing","doc":"pjm-colocation/ferc-20261210-sunshine-notice-dec17-meeting","src":["fercsum1217","sunshine1210","fercmtg1217","e1order1217"]},{"date":"Dec 17, 2026","iso":"2026-12-17c","kind":"milestone","track":"context","title":"PJM and generators answer the consumer advocates’ auction complaint","src":["jcanotice1203","jcacomplaint1127","pjmjca1217","p3epsa1217","duqjca1217","elibrary1217pm","immjca1217","elibrary1218pm"]},{"date":"Dec 17, 2026","iso":"2026-12-17d","kind":"milestone","track":"context","title":"PJM presents a road map to redesign its capacity market","src":["pjmil1217"]},{"date":"Dec 17, 2026","iso":"2026-12-17e","kind":"milestone","track":"context","title":"FERC keeps the cost sharing for MISO’s $21.8 billion regional lines","doc":"miso-long-range-complaint/order-el25-109-miso-long-range","src":["misoltrp1217"]},{"date":"Dec 17, 2026","iso":"2026-12-17f","kind":"milestone","track":"context","title":"AES Ohio refiles its agreement for a Piqua data center","doc":"pjm-aes-ohio-piqua/rec-20261217-5158","src":["aespiqua1217"]},{"date":"Dec 17, 2026","iso":"2026-12-17g","kind":"milestone","track":"context","title":"An East Texas cooperative blames data centers for a 207.9 percent rate increase","doc":"spp-swepco-demand-charge/rec-20261217-5406","src":["etec1217","swepco1207"]},{"date":"Dec 18, 2026","iso":"2026-12-18","kind":"milestone","track":"sc6","title":"MISO answers FERC staff on its large-load reliability requirements","doc":"miso-irr/rec-20261218-5230","src":["miso1218","irrdef1201","cnf1218"]},{"date":"Dec 18, 2026","iso":"2026-12-18b","kind":"milestone","track":"context","title":"PSE&G files a data center agreement that ties refunds to grid use","doc":"pjm-pseg-tea/rec-20261218-5278","src":["pseg1218","cnf1218"]},{"date":"Dec 21, 2026","iso":"2026-12-21","kind":"milestone","track":"context","title":"PJM asks FERC to dismiss Exelon’s capacity-auction complaint","doc":"exelon-prompt-auction/rec-20261221-5435","src":["pjmexelon1221","immexelon1221","p3epsa1221","talen1221","ceg1221","vistra1221","nrg1221","aeu1221","njbpu1221","jca1221","paoca1221","exelon1103"]},{"date":"Dec 21, 2026","iso":"2026-12-21b","kind":"milestone","track":"sc6","title":"Data center companies and clean energy groups ask FERC to keep SPP’s show cause case open","doc":"sc-spp/rec-20261120-5436","src":["sppresp1120","spptog1221","silverton1221","voltus1221","luminary1221","crusoe1221","cea1221","iti1221","invenergy1221","abeyance0814"]},{"date":"Dec 22, 2026","iso":"2026-12-22","kind":"milestone","track":"context","title":"PJM’s 2029/30 capacity auction clears at the cap and falls 16,313 MW short","src":["pjmbra2930","pjmpr1222"]},{"date":"Dec 28, 2026","iso":"2026-12-28","kind":"milestone","track":"context","title":"FERC staff asks PJM and Duke to explain new large-load wording in their agreement","doc":"pjm-duke-joa/rec-20261228-3005","src":["duke1228"]},{"date":"Dec 29, 2026","iso":"2026-12-29","kind":"milestone","track":"context","title":"FERC suspends SWEPCO’s new demand charge and sends it to a settlement judge","doc":"spp-swepco-demand-charge/rec-20261229-3042","src":["swepco1229"]},{"date":"Dec 30, 2026","iso":"2026-12-30","kind":"milestone","track":"gov","title":"PJM files its members’ governance package, and the transmission owners file the matching half","doc":"pjm-governance/rec-20261230-5197","src":["pjmgov1230","pjmtogov1230","cnf1230"]},{"date":"Dec 30, 2026","iso":"2026-12-30b","kind":"milestone","track":"context","title":"PSE&G files a second New Jersey data center agreement","doc":"pjm-pseg-tea/rec-20261230-5191","src":["pseg1230","cnf1230"]},{"date":"Dec 31, 2026","iso":"2026-12-31","kind":"milestone","track":"context","title":"FERC suspends the January briefs in the PJM backstop paper hearing","src":["backstop1231","pjmrbp1222","fercnotice1023"]},{"date":"Jan 5, 2027","iso":"2027-01-05","kind":"deadline","track":"sc6","title":"Comments due on SPP’s three large-load filings","src":["cnf1119","cnf1120","ceaext1124","dccext1125","sppext1201","sppext577","sppext578"]},{"date":"Jan 8, 2027","iso":"2027-01-08","kind":"deadline","track":"context","title":"Comments due on MISO’s reliability answer and PSE&G’s data center agreement","src":["cnf1218","miso1218","pseg1218"]},{"date":"Jan 15, 2027","iso":"2027-01-15","kind":"deadline","track":"e2","title":"Comments due on PJM’s Fast Energization filing and the PJM Transmission Owners’ cost terms","src":["cnf1118","errata1118","misoext1124","ceaext1124","misoext1201"]},{"date":"Jan 15, 2027","iso":"2027-01-15b","kind":"deadline","track":"context","title":"Ideas due to FERC on what to do first under BAAJA","doc":"baaja/hr2347-baaja-enrolled","src":["baajaideas1221","baaja1203"]},{"date":"Jan 20, 2027","iso":"2027-01-20","kind":"deadline","track":"gov","title":"Comments due on PJM’s governance package","doc":"pjm-governance/rec-20261230-5197","src":["cnf1230","pjmgov1230"]},{"date":"Jan 29, 2027","iso":"2027-01-29a","kind":"deadline","track":"gov","title":"Comments due on the PJM states’ governance complaint, as extended","doc":"pjm-governance/complaint-el27-27-pjm-states","src":["gov1229","pjmstates1216"]},{"date":"Mar 3, 2027","iso":"2027-03-03","kind":"deadline","track":"context","title":"BAAJA’s 90-day deadline for FERC’s data center transmission pricing","doc":"baaja/hr2347-baaja-enrolled","src":["baaja1203"]}];

  const toplines = [
    {
      h: "Why FERC chose § 206 show cause orders over a rulemaking",
      tier: "analysis",
      body: [
        "A notice-and-comment rulemaking on the ANOPR could run 2 to 5 years to a final rule and then compliance. FERC instead used the Federal Power Act’s § 206 “show cause” mechanism. It makes a threshold finding that the existing tariffs may be unjust and unreasonable for want of large-load provisions. It then shifts the burden onto each RTO/ISO to defend the status quo or file a fix on a 60-day clock.",
        "The move converts DOE’s April 30, 2026 “final action” deadline into concrete, near-term obligations across all six markets at once. Speed-to-power is written into procedure. It also keeps FERC on firmer jurisdictional ground than a one-size rule, because § 206 lets the record build market-by-market.",
      ],
      src: ["fercPR", "aaf", "akin"],
    },
    {
      h: "Each order is tailored to its RTO",
      tier: "analysis",
      body: [
        "FERC expressly rejected a one-size-fits-all rule, citing differences in each operator’s market design, stakeholder composition, geography, and progress to date. Each order carries the same five-category template but lets each RTO define “large load” and set region-specific operational requirements.",
        "That respect for regional variation is both substantive (SPP’s HILL and CAISO’s non-Order-888 service model differ) and strategic: tailored orders are harder to attack as arbitrary on rehearing than a single generic rule imposed across six unlike markets.",
      ],
      src: ["fercPR", "fercFS"],
    },
    {
      h: "Consumer protection: cost causation and transparency",
      tier: "analysis",
      body: [
        "Running through all five categories is one worry: that the cost of connecting multi-hundred-MW loads lands on ordinary ratepayers. FERC’s answer is cost causation made visible: pro forma cost-recovery agreements so large loads bear network-upgrade risk, plus transparency into how upgrade costs are identified, allocated, and communicated.",
        "Chairman Laura V. Swett framed it as doing both at once: investor certainty (protect existing deals) and consumer safeguards (guard against cost-shifting). The orders pair the speed mandate with that ratepayer guardrail and ask for both.",
      ],
      src: ["fercPR", "utilitydive", "substack"],
    },
  ];

  /* ---------------------------------------------------------------- TAB 2 */
  const categories = [
    {
      n: 1, key: "study",
      title: "Transmission Service to Eligible Customers on Behalf of Large Loads",
      ferc: "Developing efficient transmission-service application and study processes, including consideration of alternative transmission technologies.",
      detail: "Each RTO must show an efficient, non-discriminatory path for a large load to request transmission service and be studied, and must consider grid-enhancing / alternative transmission technologies (e.g., reconductoring, dynamic line ratings, advanced power-flow control) before defaulting to conventional network upgrades. The DOE ANOPR roots this in the Order No. 2003 / 2023 generator-interconnection toolkit: standardized study deposits, readiness requirements, and withdrawal penalties to deter speculative ‘phantom’ load requests and sharpen demand forecasting.",
      doe: ["Limit reforms to interconnections directly to transmission (seven-factor test).", "Standardized study deposits, readiness requirements, withdrawal penalties.", "Same option-to-build afforded to generator interconnection customers."],
      src: ["fercFS", "fercPR", "doe403"],
    },
    {
      n: 2, key: "cost",
      title: "Cost Shifting Risk Among Transmission Customers",
      ferc: "Preventing cost shifting and requiring transparency into transmission costs.",
      detail: "FERC flags a lack of transparency in how RTOs assign and recover network-upgrade costs, and an absence of pro forma cost-recovery agreements that put the risk and cost of upgrades on the large-load customer. The remedy is cost causation made auditable: identify, allocate, and communicate the cost of serving large loads so they don’t migrate onto other transmission customers’ bills. The DOE principles supply the mechanics: 100% network-upgrade responsibility (with an open question on crediting over a term), transmission service billed on withdrawal rights, and ancillary services on peak demand without netting co-located generation.",
      doe: ["Load/hybrid facilities responsible for 100% of assigned network upgrades; crediting an open question.", "Transmission service charged on withdrawal rights.", "Ancillary services on peak demand; co-located generation ignored."],
      src: ["fercFS", "utilitydive", "doe403"],
    },
    {
      n: 3, key: "colo",
      title: "Co-Location Arrangements and Load with Behind the Meter Generation",
      ferc: "Accommodating co-location agreements and behind-the-meter generation.",
      detail: "The orders direct each RTO to set clear terms for loads that sit at or near their own generation, the data-center-plus-power-plant configuration. FERC handles PJM’s co-located loads in a separate proceeding (Item E-2, EL25-49), but the show cause orders push the other five to address it. The DOE ANOPR frames co-location as ‘hybrid facilities’: study load and generation together to minimize upgrades, allocate injection/withdrawal rights, and require system-protection equipment to enforce them. One commentator reads the orders as reopening BTM configurations that a December PJM ruling had narrowed.",
      doe: ["Study load + generation together to cut network upgrades.", "Hybrid facilities studied by requested injection/withdrawal rights (e.g., 500 MW load + 600 MW gen, 100 MW injection, 0 withdrawal).", "System-protection facilities to prevent unauthorized injections/withdrawals."],
      src: ["fercFS", "whitecase", "substack", "doe403"],
    },
    {
      n: 4, key: "flex",
      title: "Extending New Transmission Services to Eligible Customers Taking Service on Behalf of Flexible Large Loads",
      ferc: "Providing new transmission services for flexible large loads.",
      detail: "Loads willing to curtail are worth more to the system than firm loads of the same size, because the operator can lean on them in tight conditions. FERC wants new service products that reward flexibility, and DOE asks whether a curtailable load’s interconnection study could be expedited (potentially to 60 days), provided the operator’s ability to curtail/dispatch is firm enough to fold the facility into operations and planning. This is the lever that most directly delivers ‘speed to power.’",
      doe: ["Expedite the study of loads that agree to be curtailable (and dispatchable hybrids).", "Operator curtailment/dispatch control must suffice for operations + planning.", "Open question: can such expedited studies finish in 60 days?"],
      src: ["fercFS", "doe403"],
    },
    {
      n: 5, key: "proximate",
      title: "Interconnection Customers Serving Electrically Proximate Large Load and Co-Located Load",
      ferc: "Developing a process to study generating facilities that serve electrically proximate large loads and co-located loads.",
      detail: "When an existing power plant proposes to partially shut down (or carve out output) to serve a new neighboring load, that can strip capacity the grid was counting on. FERC wants a defined study process for generation serving electrically proximate loads. DOE’s principle 10 is precise: such a partial suspension must clear an SSR/RMR-type reliability study that looks ≥ 3 years ahead at forecast load growth, can proceed only after any needed upgrades are in service, and puts those upgrade costs on the generator. SPP’s High Impact Large Load Generation Assessment (HILLGA) is the working model.",
      doe: ["SSR/RMR-type study for an existing plant’s partial suspension to serve a new co-located load.", "Study must consider system conditions ≥ 3 years out, including forecast load growth.", "Suspension only after reliability upgrades are in service; upgrade cost on the generator."],
      src: ["fercFS", "fercPR", "doe403"],
    },
  ];

  // Per-order content below is quoted/cited directly from the OCR'd order PDFs (caption-verified).
  // `cite` = official FERC reporter cite; `pages` = order length; `dir` = quoted directives (p = paragraph);
  // `reg` = region-specific findings stated in the order.
  const dockets = [
    {
      item: "E-7", rto: "PJM", rtoFull: "PJM Interconnection, L.L.C.", docket: "EL26-67-000", next: { iso: "2027-01-15", what: "Comments due on PJM’s Fast Energization filing (ER27-531) and the transmission owners’ cost terms (ER27-520). Comments on the ride-through filing (ER27-522) closed Dec 7." }, url: "e7", pdf: "orders/e-7-pjm-el26-67-000.pdf",
      region: "Mid-Atlantic / 13 states + DC", cite: "195 FERC ¶ 61,211", pages: 114,
      respondents: "PJM + 45 named transmission owners",
      // The Aug 14, 2026 order that stopped this docket's clock. Text committed at
      // sources/text/abeyance/ and quoted verbatim from it, never from the docket-sheet description.
      abeyance: {
        accession: "20260814-3059", cite: "196 FERC ¶ 61,129", kind: "letter order", issued: "2026-08-14",
        due: "2026-11-16", answers: "2026-12-16",
        granted: "PJM, the Indicated PJM Transmission Owners and Silver Run Electric",
        note: "Three separate motions granted at once. The order records the stakeholder calendar it relied on: sessions Jul 30, Aug 18 and Sep 16, and an advisory vote at the Members Committee on Oct 28. PJM says it will file under §205 in early-to-mid November; the Transmission Owners say no later than Nov 16.",
        quote: "the obligation of the respondent(s) who have made such an FPA section 205 filing to file a response to the Show Cause Order will be suspended, and this proceeding will continue to be held in abeyance pending further Commission directive in this proceeding.",
        src: ["abeyance0814", "elibrary0823"],
      },
      commishPages: { swett: 87, rosner: 93, see: 99, chang: 104, lacerte: 113 },
      status: "Co-location rules already in place",
      unique: "PJM is the control case, the one region that does not start from a blank page. FERC built PJM’s co-location rules in the parallel EL25-49 proceeding (finalized the same morning in Item E-2), so E-7 asks PJM to carry those new services (Interim NITS and Firm/Non-Firm Contract Demand) into a general large-load framework. The catch: every request still runs through one ‘first-ready, first-served’ clustered New Services Queue with no large-load-specific study, even though an Eligible Customer already pays ‘100% of the costs of the minimum amount of Network Upgrades’ its request triggers. So the order presses how to add flexible-load service and protect deals nearing completion without breaking that queue.",
      asks: [
        "Protecting existing deals: a reasonable implementation period, and time to finalize agreements nearing completion when the new tariff provisions are filed (Section IV).",
        "Whether the new flexible-load services would change regional and local transmission planning, given uncertainty in the type, location, and quantity of such loads (Section IV).",
        "Whether a generating facility serving an electrically proximate or co-located load could join PJM’s energy, ancillary-services, and capacity markets, and how it would be accredited (Section IV).",
      ],
      dir: [
        { t: "Application / study process", reform: "study", q: "the application process, study procedures, and ongoing operational requirements that apply to Eligible Customers seeking transmission service on behalf of large loads", p: "P 6(a)", pg: 7 },
        { t: "Alternative transmission technologies", reform: "study", q: "require the evaluation of alternative transmission technologies in transmission service request studies … to accurately account for advanced transmission technologies", p: "P 70", pg: 70 },
        { t: "Cost-recovery agreement", reform: "cost", q: "a pro forma cost recovery agreement between PJM, the relevant transmission owner, and Eligible Customer … to mitigate the risk of cost shifting among transmission customers", p: "P 77", pg: 28 },
        { t: "Cost transparency", reform: "cost", q: "publicly post and regularly update data that details … proposed large load additions … the planned Network Upgrades … and cost estimates for those Network Upgrades", p: "P 71", pg: 51 },
        { t: "Service for flexible loads", reform: "flex", q: "transmission services that reflect Eligible Customers taking transmission service on behalf of flexible large loads that are willing and able to limit their use of the transmission system", p: "P 85", pg: 56 },
      ],
      reg: [
        { t: "Co-location and behind-the-meter generation were already settled in the separate PJM Co-Location Order (193 FERC ¶ 61,217, Dec. 18, 2025; reh’g 195 FERC ¶ 61,209); this §206 order builds on that record rather than re-litigating it." },
        { t: "Directs PJM to extend the services created there (Interim NITS, Firm and Non-Firm Contract Demand) to flexible large loads.", p: "P 85", pg: 56, a: "willing and able to limit their use of the transmission system" },
        { t: "The only order to fix a distance test: an ‘electrically proximate large load’ is one no more than two substations from the generating facility.", p: "P 62", pg: 62, a: "no more than two substations" },
        { t: "Targets large co-located loads of 50 MW or greater for new generator-interconnection study procedures, tied to the Co-Location Order’s definition.", p: "P 62", pg: 62, a: "50 MW or greater" },
        { t: "Excludes named non-public-utility TOs (e.g., AMP Transmission, Cleveland Public Power, East Kentucky Power Cooperative) from the show-cause directive under FPA § 201(f), but PJM must still answer for their Tariff provisions.", p: "P 7 n.13", pg: 7, a: "AMP Transmission" },
        { t: "Today PJM studies every new request in one first-ready, first-served, three-phase clustered ‘New Services Queue’ (Part VIII of the Tariff), with no study provisions specific to large loads.", p: "pp. 21", pg: 21, a: "first-ready, first-served clustered cycle" },
        { t: "Under the existing cost rule, an Eligible Customer already pays 100% of the minimum Network Upgrades its request triggers that would not have been in the Regional Transmission Expansion Plan, net of benefits and not less than zero.", p: "pp. 22", pg: 22, a: "100% of the costs of the minimum amount of Network Upgrades" },
      ],
      respondentList: ["AEP Appalachian Transmission Company, Inc.", "AEP Indiana Michigan Transmission Company, Inc.", "AEP Kentucky Transmission Company, Inc.", "AEP Ohio Transmission Company, Inc.", "AEP West Virginia Transmission Company, Inc.", "Allegheny Electric Cooperative, Inc.", "American Transmission Systems, Incorporated", "Appalachian Power Company", "Atlantic City Electric Company", "Baltimore Gas and Electric Company", "Commonwealth Edison Company", "Commonwealth Edison Company of Indiana, Inc.", "Dayton Power and Light Company", "Delmarva Power & Light Company", "Duke Energy Kentucky, Inc.", "Duke Energy Ohio, Inc.", "Duquesne Light Company", "Essential Power Rock Springs, LLC", "Hudson Transmission Partners, LLC", "Indiana Michigan Power Company", "Jersey Central Power & Light Company", "Kentucky Power Company", "Keystone Appalachian Transmission Company", "Kingsport Power Company", "Linden VFT, LLC", "Mid-Atlantic Interstate Transmission, LLC", "Monongahela Power Company", "Neptune Regional Transmission System, LLC", "NextEra Energy Transmission MidAtlantic Indiana, Inc.", "Ohio Power Company", "Ohio Valley Electric Corporation", "Old Dominion Electric Cooperative", "PECO Energy Company", "PPL Electric Utilities Corporation", "The Potomac Edison Company", "Potomac Electric Power Company", "Public Service Electric and Gas Company", "Rockland Electric Company", "Silver Run Electric, LLC", "Trans-Allegheny Interstate Line Company", "Transource West Virginia, LLC", "UGI Utilities, Inc.", "Virginia Electric and Power Company", "Wabash Valley Power Association, Inc.", "Wheeling Power Company"],
    },
    {
      item: "E-8", rto: "MISO", rtoFull: "Midcontinent Independent System Operator, Inc.", docket: "EL26-70-000", next: { iso: "2027-01-15", what: "Comments due on GRITS (ER27-527), the date FERC set on Dec 1. Comments on ER27-526 closed Dec 16; FERC did not rule on the request to move them to Jan 15." }, url: "e8", pdf: "orders/e-8-miso-el26-70-000.pdf",
      region: "15 states, Midwest + South", cite: "195 FERC ¶ 61,212", pages: 115,
      respondents: "MISO + 30 named transmission owners",
      // The Aug 14, 2026 order that stopped this docket's clock. Text committed at
      // sources/text/abeyance/ and quoted verbatim from it, never from the docket-sheet description.
      abeyance: {
        accession: "20260814-3058", cite: "196 FERC ¶ 61,133", kind: "letter order", issued: "2026-08-14",
        due: "2026-11-16", answers: "2026-12-16",
        granted: "MISO and the MISO Transmission Owners",
        note: "The only contested one. American Municipal Power had argued the motion failed the order's own abeyance standard and asked FERC to condition any pause on MISO bringing a cost-transparency proposal to stakeholders within 20 days. FERC granted the abeyance without that condition, but answered the objection in the order itself.",
        quote: "noting AMP’s answer opposing the Abeyance Motion, we remind MISO and the Transmission Owners that, should their FPA section 205 filings not address all of the Commission’s preliminary findings in the Show Cause Order, the Commission will address those issues through the show cause proceeding.",
        src: ["abeyance0814", "elibrary0823"],
      },
      commishPages: { swett: 91, rosner: 96, see: 102, chang: 106, lacerte: 114 },
      status: "Early-stage large-load rules",
      unique: "MISO is the cost-allocation stress test. Its tariff still studies new load at its maximum demand ‘regardless of the load’s operational capabilities or willingness to be curtailed,’ and the resulting network upgrades are ‘rolled into the relevant transmission owner’s base zonal rates,’ spread across that utility’s wholesale customers. MISO itself told its Large Load Working Group the tariff does ‘not provide a consistent or transparent framework’ for large loads. E-8 presses whether flexible service and a pro forma cost-recovery agreement can keep those upgrade costs on the load that caused them.",
      asks: [
        "Whether and how Eligible Customers taking the new services would be charged for regulation and black-start service (P 99).",
        "An appropriate minimum level of cost recovery and financial security under any cost-recovery agreement (P 119).",
      ],
      dir: [
        { t: "Application / study / operating requirements", reform: "study", q: "the application process, study procedures, and ongoing operational requirements that apply to Eligible Customers seeking transmission service on behalf of large loads", p: "P 6(a)", pg: 6 },
        { t: "Proximate-generation service", reform: "proximate", q: "the rates, terms, and conditions of service applicable to interconnection customers serving electrically proximate large load or co-located load", p: "P 6(e)", pg: 7 },
        { t: "Alternative transmission technologies", reform: "study", q: "require the evaluation of alternative transmission technologies in transmission service request studies, using models that are capable of evaluating the transmission system", p: "P 119", pg: 74 },
        { t: "Cost-recovery agreement", reform: "cost", q: "a pro forma cost recovery agreement between MISO, the relevant transmission owner, and Eligible Customer taking transmission service on behalf of the large load to mitigate the risk of cost shifting", p: "P 6(b)", pg: 6 },
        { t: "Minimum cost recovery / security", reform: "cost", q: "what an appropriate minimum level of cost recovery and financial security from an Eligible Customer would be under any such agreements", p: "P 119", pg: 74 },
        { t: "Co-location ancillary charges", reform: "colo", q: "whether and how Eligible Customers taking one of the new transmission services on behalf of Eligible Loads will be charged for their use of regulation and black start services", p: "P 99", pg: 58 },
        { t: "Services for flexible / co-located loads", reform: "flex", q: "transmission services that reflect Eligible Customers taking transmission service on behalf of co-located loads, load with behind the meter generation, and flexible large loads", p: "P 6(d)", pg: 7 },
      ],
      reg: [
        { t: "MISO is developing a zero-injection generator-interconnection-agreement process for co-located generation, but its Tariff has no standard procedures for it and doesn’t specify how MISO studies the reliability impacts.", p: "PP 32, 57", pg: 57, a: "zero-injection" },
        { t: "Existing services are limited to NITS and firm/non-firm Point-To-Point; the Tariff lacks the Interim NITS and Contract Demand services developed in the PJM co-location proceeding.", p: "P 104", pg: 61, a: "firm and non-firm Point-To-Point Transmission Service" },
        { t: "MISO leans on its Expedited Project Review (Attachment FF) for out-of-cycle approval of local projects, with applications rising on data-center growth.", p: "PP 21-22", pg: 21, a: "Expedited Project Review" },
        { t: "MISO itself told its Large Load Working Group the Tariff does ‘not provide a consistent or transparent framework to evaluate’ large loads.", p: "PP 29-32", pg: 24, a: "consistent or transparent framework" },
        { t: "MISO’s Tariff doesn’t distinguish by load size and studies new load (Module B) separately from generator interconnection, and service is requested at the load’s maximum demand, regardless of any willingness to be curtailed.", p: "pp. 19-20", pg: 20, a: "regardless of the load's operational capabilities or willingness to be curtailed" },
        { t: "Network Upgrades for new load enter the MISO Transmission Expansion Plan (MTEP) and roll into the transmission owner’s base zonal rates (Attachments N and O), shared among that TO’s wholesale customers by usage.", p: "pp. 20-21", pg: 20, a: "rolled into the relevant transmission owner's base zonal rates" },
      ],
      respondentList: ["AEP Indiana Michigan Transmission Company, Inc.", "ALLETE, Inc.", "Ameren Illinois Company", "Ameren Transmission Company of Illinois", "American Transmission Company, LLC", "Cleco Power LLC", "Duke Energy Indiana, LLC", "Entergy Arkansas, LLC", "Entergy Louisiana, LLC", "Entergy Mississippi, LLC", "Entergy New Orleans, LLC", "Entergy Texas, Inc.", "GridLiance Heartland LLC", "Indianapolis Power & Light Company", "International Transmission Company", "ITC Midwest LLC", "Michigan Electric Transmission Company, LLC", "MidAmerican Energy Company", "Montana-Dakota Utilities Company", "Northern Indiana Public Service Company LLC", "Northern States Power Company, a Minnesota Corporation", "Northern States Power Company, a Wisconsin Corporation", "Northwestern Wisconsin Electric Company", "Otter Tail Power Company", "Pioneer Transmission, LLC", "Republic Transmission, LLC", "Southern Indiana Gas & Electric Company", "Union Electric Company", "Wabash Valley Power Association, Inc.", "Wolverine Power Supply Cooperative, Inc."],
    },
    {
      item: "E-9", rto: "SPP", rtoFull: "Southwest Power Pool, Inc.", docket: "EL26-68-000", next: { iso: "2027-01-05", what: "Comments due on SPP’s three §205 filings (ER27-559, ER27-577, ER27-578), the date FERC set on Dec 1. Answers on SPP’s Nov 20 response in EL26-68 closed Dec 21." }, url: "e9", pdf: "orders/e-9-spp-el26-68-000.pdf",
      region: "Central U.S., 14+ states", cite: "195 FERC ¶ 61,213", pages: 92,
      respondents: "SPP + 22 named transmission owners",
      // The Aug 14, 2026 order that stopped this docket's clock. Text committed at
      // sources/text/abeyance/ and quoted verbatim from it, never from the docket-sheet description.
      abeyance: {
        accession: "20260814-3060", cite: "196 FERC ¶ 61,128", kind: "letter order", issued: "2026-08-14",
        due: "2026-11-20", answers: "2026-12-21",
        granted: "SPP and eleven joint movants, among them AEP, Evergy, ITC Great Plains, Oklahoma Gas and Electric, Tri-State and Xcel",
        note: "The outlier of the six. The movants asked for 95 days rather than 90, up to and including Nov 20, and FERC granted exactly that, leaving SPP four days behind every other docket.",
        quote: "we will grant the Abeyance Motion filed by Joint Movants. We will hold this FPA section 206 proceeding in abeyance, in full, including responses to the Show Cause Order and briefing questions, for 95 days.",
        src: ["abeyance0814", "elibrary0823"],
      },
      commishPages: { swett: 68, rosner: 73, see: 78, chang: 83, lacerte: 92 },
      status: "Most mature: HILL / HILLGA",
      unique: "SPP is the benchmark for the other five. E-9 adopts SPP’s own ‘High Impact Large Load’ (HILL) definition, commends its ‘High Impact Large Load Generation Assessment’ (HILLGA) and Conditional HILL Service, and leaves the Attachment Z1/AQ/AX study stack and Highway/Byway cost split intact. In this framework FERC finds only two gaps: no requirement to evaluate alternative transmission technologies, and no pro forma terms to ‘memorialize ongoing operational requirements in a transmission service agreement.’ The remaining ask is a mechanism to credit large-load payments back through transmission owners’ revenue requirements.",
      asks: [
        "A mechanism to credit large-load cost-recovery payments toward transmission owners’ revenue requirements (Ordering (B)(1)(b)).",
        "Evaluating alternative transmission technologies in all instances without a customer request, and, if conventional upgrades are chosen instead, justifying why (P 46).",
      ],
      dir: [
        { t: "Alternative tech + operational terms", reform: "study", q: "require the evaluation of alternative transmission technologies, and memorialize ongoing operational requirements in a transmission service agreement", p: "Ordering (B)(1)(a)", pg: 21 },
        { t: "Evaluate alt tech by default", reform: "study", q: "in all instances, without the need for a request from the Eligible Customer seeking transmission service on behalf of large load", p: "P 46", pg: 52 },
        { t: "Cost-recovery + crediting", reform: "cost", q: "establish a mechanism to ensure such payments are appropriately credited toward transmission owners’ transmission revenue requirements", p: "Ordering (B)(1)(b)", pg: 21 },
        { t: "Co-location service", reform: "colo", q: "address the rates, terms, and conditions of service that apply to co-location arrangements", p: "Ordering (B)(1)(c)", pg: 21 },
        { t: "New services for flexible loads", reform: "flex", q: "transmission services that reflect Eligible Customers taking transmission service on behalf of co-located loads, load with behind the meter generation, and flexible large loads", p: "Ordering (B)(1)(d)", pg: 22 },
      ],
      reg: [
        { t: "The order adopts SPP’s own HILL (High Impact Large Load) definition as its definition of ‘large load,’ and treats ‘flexible’ loads as the HILL subset not co-located with generation and willing to limit withdrawals.", p: "PP 4, 6 n.16", pg: 6, a: "not co-located with generation" },
        { t: "FERC commends SPP’s already-approved HILL study process and HILLGA (High Impact Large Load Generation Assessment, accepted Jan. 14, 2026, 194 FERC ¶ 61,031), which expedites generation serving an electrically proximate HILL.", p: "PP 15-18", pg: 18, a: "High Impact Large Load Generation Assessment" },
        { t: "SPP’s Conditional HILL Service (CHILLS, accepted June 5, 2026) is an as-available, non-firm, 7-year-max service, curtailable until firm service is available.", p: "P 17", pg: 19, a: "Conditional High Impact Large Load Service" },
        { t: "FERC points SPP to its under-development Price Adaptive Load Service (PALS), a non-firm option for price-sensitive flexible loads, and its Highway/Byway (Attachment J) cost-allocation process as the existing baseline.", p: "PP 19-21", pg: 20, a: "Price Adaptive Load Service" },
        { t: "Even in this leading framework FERC finds only two gaps: no requirement to evaluate alternative transmission technologies, and no pro forma terms memorializing operational requirements in a transmission service agreement.", p: "P 27", pg: 21, a: "memorialize ongoing operational requirements in a transmission service agreement" },
        { t: "SPP’s baseline study is Attachment Z1 (Aggregate Transmission Service Study) plus Attachments AQ (Delivery Point Assessment) and AX (Provisional Load Process); the HILL process layers enhanced study on top of these.", p: "pp. 17-19", pg: 17, a: "Aggregate Transmission Service Study" },
        { t: "Its Highway/Byway cost allocation (Attachment J) splits Network-Upgrade costs by voltage: 300 kV and above region-wide (postage stamp), 100 to 300 kV one-third regional / two-thirds subregional, and 100 kV and below fully local.", p: "pp. 17", pg: 17, a: "for facilities at 300 kV or above" },
      ],
      respondentList: ["AEP Oklahoma Transmission Company, Inc.", "AEP Southwestern Transmission Company, Inc.", "Deseret Generation & Transmission Co-operative, Inc.", "Empire District Electric Company", "Evergy Kansas Central, Inc.", "Evergy Kansas South, Inc.", "Evergy Metro, Inc.", "Evergy Missouri West, Inc.", "GridLiance High Plains LLC", "ITC Great Plains, LLC", "Mountrail-Williams Electric Cooperative", "NextEra Energy Transmission Southwest, LLC", "NorthWestern Energy Public Service Corporation", "Oklahoma Gas and Electric Company", "Prairie Wind Transmission, LLC", "Public Service Company of Oklahoma", "Southwestern Electric Power Company", "Southwestern Public Service Company", "Transource Missouri, LLC", "Transource Oklahoma, LLC", "Tri-State Generation and Transmission Association, Inc.", "Upper Missouri G. & T. Electric Cooperative, Inc."],
    },
    {
      item: "E-10", rto: "CAISO", rtoFull: "California Independent System Operator Corp.", docket: "EL26-71-000", next: { what: "Comments on CAISO’s ER27-532 and the SCE, PG&E, SDG&E, DCR Transmission and Viridon Path 15 filings closed Dec 16, and on six smaller California owners’ filings Dec 7. No FERC order yet." }, url: "e10", pdf: "orders/e-10-caiso-el26-71-000.pdf",
      region: "California (+ WEIM footprint)", cite: "195 FERC ¶ 61,214", pages: 118,
      respondents: "CAISO + 24 Participating Transmission Owners",
      // The Aug 14, 2026 order that stopped this docket's clock. Text committed at
      // sources/text/abeyance/ and quoted verbatim from it, never from the docket-sheet description.
      abeyance: {
        accession: "20260814-3061", cite: "196 FERC ¶ 61,131", kind: "order", issued: "2026-08-14",
        due: "2026-11-16", answers: "2026-12-16",
        granted: "CAISO, DCR Transmission and the Joint Participating Transmission Owners",
        note: "It is the only one of the six issued as a full Commission order; the other five are letter orders. It also granted the Six Cities' and the Western Area Power Administration's motions to rescind the order as against them, as non-public utilities under FPA §201(f). No answers were filed against either rescission motion. CAISO targets Board of Governors and Western Energy Market Governing Body approval by Oct 28.",
        quote: "the Show Cause Order is rescinded as against each of the Six Cities and WAPA and the caption of the proceeding has been amended to reflect their removal from the proceeding.",
        src: ["abeyance0814", "elibrary0823"],
      },
      commishPages: { swett: 93, rosner: 98, see: 104, chang: 109, lacerte: 117 },
      // The one genuine per-order divergence found among the five commissioners' concurrences (verified
      // by comparing the full statement text in all six orders, not just the pre-selected quotes — see
      // tools/verify-commish-tailoring.mjs). Chang's CAISO copy carries one extra footnote the other five
      // orders don't. Additive only: commishBlock() layers this onto Chang's normal row, it does NOT use
      // the `commish` override field (that field REPLACES the whole five-commissioner list, which is
      // right for E-2 — only Chang wrote there — but wrong here, where all five wrote and four are common).
      commishAside: { chang: { pg: 111, note: "This is particularly true in CAISO, which does not rely upon the Order No. 888 NITS framework." } },
      status: "No Order No. 888 service",
      unique: "CAISO is the translation problem. It ‘does not offer traditional Order No. 888 network and point-to-point transmission services, offers no firm, long-term transmission reservations of capacity,’ and its Participating TOs (not CAISO itself) ‘play the lead role in managing the interconnection of load’ inside California’s state planning and forecasting processes. So E-10 gives CAISO an alternative no other order offers: either build equivalent large-load protections, or explain why its single daily service and Transmission Access Charge (TAC/RAC) framework already solves the same cost and reliability problems.",
      asks: [
        "Whether, given that CAISO does not offer Order No. 888 service, its existing framework already addresses the concerns, or what equivalent options it would create (p. 60).",
        "How load-addition study procedures and operational requirements would work when its Participating TOs, not CAISO, lead load interconnection.",
      ],
      dir: [
        { t: "Application / study process", reform: "study", q: "the application process, study procedures, and ongoing operational requirements that apply to Eligible Customers seeking transmission service on behalf of large loads", p: "P 5", pg: 25 },
        { t: "Alternative transmission technologies", reform: "study", q: "they lack clear and consistent provisions requiring the evaluation of alternative transmission technologies as potential solutions to accommodate an Eligible Customer’s request", p: "PP 152-153", pg: 39 },
        { t: "Cost-recovery agreement", reform: "cost", q: "a pro forma cost recovery agreement between CAISO, the relevant transmission owner, and Eligible Customer … to mitigate the risk of cost shifting among transmission customers", p: "§ III.B.3", pg: 25 },
        { t: "BTMG netting", reform: "colo", q: "it allows load with BTMG to net its BTMG against its load for purposes of calculating Regional Access Charges", p: "pp. 60-61", pg: 60 },
        { t: "Service for flexible loads", reform: "flex", q: "it does not include transmission services that reflect … flexible large loads that are willing and able to limit their use of the transmission system under certain conditions", p: "§ III.D", pg: 62 },
      ],
      reg: [
        { t: "CAISO is the structural outlier: it ‘does not offer traditional Order No. 888 network and point-to-point transmission services, offers no firm, long-term transmission reservations of capacity, and does not provide a formal application process for transmission service.’", p: "P 19", pg: 17, a: "does not offer traditional Order No. 888" },
        { t: "It offers only a single ‘daily’ service; all non-historical, non-wheeling energy is treated as ‘new firm use,’ and CAISO curtails on Tariff-defined scheduling priorities.", p: "pp. 17-18", pg: 18, a: "new firm use" },
        { t: "The Participating TOs ‘play the lead role in managing the interconnection of load’; CAISO’s own role is accounting for state-projected load in its Transmission Planning Process.", p: "p. 18", pg: 18, a: "play the lead role in managing the interconnection of load" },
        { t: "That planning process is tightly bound to California state processes: the CEC’s statewide demand forecast and the CPUC’s integrated resource plans.", p: "p. 18", pg: 18, a: "integrated resource plans" },
        { t: "Alternative compliance path no other order offers: CAISO may explain whether, ‘given that CAISO does not offer the transmission services required by Order No. 888,’ its framework already addresses the concerns.", p: "p. 60", pg: 60, a: "does not offer the transmission services required by Order No. 888" },
        { t: "Scheduling Coordinators submit bids or self-schedules for all Eligible Customers; CAISO dispatches the market with all available capacity and curtails on Tariff-defined scheduling priorities when capacity runs short.", p: "pp. 18", pg: 18, a: "Scheduling Coordinators represent" },
        { t: "Participating TOs recover upgrade costs through the Transmission Access Charge: a Local Access Charge for the local component, plus a region-wide Regional Access Charge: a ‘postage stamp’ rate divided by gross load and assessed to all market participants (the high-voltage facilities sit in the regional component, low-voltage in the local).", p: "pp. 19-20", pg: 20, a: "Regional Access Charge" },
      ],
      respondentList: ["Citizen S-Line Transmission LLC", "Citizens Sunrise Transmission LLC", "Citizens Sycamore-Penasquitos Transmission LLC", "City of Anaheim, California", "City of Azusa, California", "City of Banning, California", "City of Colton, California", "City of Pasadena, California", "City of Riverside, California", "DCR Transmission, L.L.C.", "DesertLink, LLC", "GridLiance West LLC", "Horizon West Transmission, LLC", "LS Power Grid California, LLC", "Morongo Transmission LLC", "Pacific Gas and Electric Company", "San Diego Gas & Electric Company", "Southern California Edison Company", "Startrans IO, L.L.C.", "SunZia Transmission, LLC", "Trans Bay Cable LLC", "Valley Electric Association, Inc.", "Viridon Path 15, LLC", "Western Area Power Administration"],
    },
    {
      item: "E-11", rto: "ISO-NE", rtoFull: "ISO New England Inc.", docket: "EL26-72-000", next: { what: "Comments on ISO-NE’s filing (ER27-484) closed Dec 4. No FERC order yet." }, url: "e11", pdf: "orders/e-11-isone-el26-72-000.pdf",
      region: "Six New England states", cite: "195 FERC ¶ 61,215", pages: 115,
      respondents: "ISO-NE + 16 Participating Transmission Owners",
      // The Aug 14, 2026 order that stopped this docket's clock. Text committed at
      // sources/text/abeyance/ and quoted verbatim from it, never from the docket-sheet description.
      abeyance: {
        accession: "20260814-3056", cite: "196 FERC ¶ 61,132", kind: "letter order", issued: "2026-08-14",
        due: "2026-11-16", answers: "2026-12-16",
        granted: "ISO New England and the Participating Transmission Owners Administrative Committee",
        note: "Follows through on the intent ISO-NE signaled publicly on Jun 29, the first region to say it would ask. The New England States Committee on Electricity answered in support.",
        src: ["abeyance0814", "elibrary0823"],
      },
      commishPages: { swett: 92, rosner: 97, see: 102, chang: 107, lacerte: 115 },
      status: "Transmission-constrained grid",
      unique: "ISO-NE is the small-system, big-load case. FERC flags a system peaking at only ‘30,000 MW’ with significant transmission constraints, and a ‘CELT load forecast’ that generally excludes proposed data centers, so a single large customer can move the regional needle. E-11 turns that into concrete planning questions: how Schedule 22/23 cluster studies, Pool Transmission Facilities at ‘69 kV’ and above, and the Monthly Regional Network Load behind-the-meter-netting rules should change, and whether to import PJM’s MW-threshold remedy for that netting.",
      asks: [
        "How it would study and serve large loads on a system peaking at only ~30,000 MW with significant transmission constraints (P 11 n.31).",
        "Applying a PJM-style MW threshold to the ‘Monthly Regional Network Load’ behind-the-meter-netting definition (P 60).",
      ],
      dir: [
        { t: "Application / study process", reform: "study", q: "the application process, study procedures, and ongoing operational requirements that apply to Eligible Customers seeking transmission service on behalf of large loads", p: "P 5", pg: 25 },
        { t: "Alternative transmission technologies", reform: "study", q: "require the evaluation of alternative transmission technologies in transmission service request studies, using models that are capable of evaluating the transmission system", p: "P 75", pg: 75 },
        { t: "Cost-recovery agreement", reform: "cost", q: "a pro forma cost recovery agreement between ISO-NE, the relevant transmission owner, and Eligible Customer … to mitigate the risk of cost shifting", p: "P 6", pg: 6 },
        { t: "BTMG netting", reform: "colo", q: "it allows load with BTMG to net its BTMG against its load for purposes of calculating Regional Network Service charges", p: "P 60", pg: 60 },
        { t: "Proximate-generation service", reform: "proximate", q: "the rates, terms, and conditions of service applicable to interconnection customers serving electrically proximate large load or co-located load", p: "P 7", pg: 7 },
      ],
      reg: [
        { t: "FERC frames the risk as particularly acute in New England, citing significant transmission constraints and a system peak of only ~30,000 MW.", p: "P 11 n.31", pg: 11, a: "30,000 MW" },
        { t: "ISO-NE allocates Regional Network Service network-upgrade costs to the Eligible Customer the same way as generator-interconnection costs under Schedule 11.", p: "P 20", pg: 20, a: "Schedule 11" },
        { t: "Its Tariff lets Network Customers net BTMG via the ‘Monthly Regional Network Load’ definition; the order imports the PJM MW-threshold remedy.", p: "P 60", pg: 60, a: "Monthly Regional Network Load" },
        { t: "ISO-NE plans off the CELT load forecast, which does not generally include large proposed loads such as data centers. The order extends the PJM co-location services (compliance accepted Apr. 16, 2026, 195 FERC ¶ 61,030) here, with regional variation (PP 57-59).", p: "P 22", pg: 22, a: "CELT load forecast" },
        { t: "ISO-NE routes a large-load request through the same Cluster Study it uses for generator interconnection and Elective Transmission Upgrades, with study and commercial-readiness deposits under Schedule 22 (requests over 20 MW) or Schedule 23 (20 MW or less).", p: "pp. 19", pg: 19, a: "Schedule 22" },
        { t: "Its backbone is Regional Network Service over Pool Transmission Facilities (rated 69 kV and above), alongside Local Network Service and firm or non-firm Local Point-to-Point Service.", p: "pp. 18", pg: 18, a: "69 kV" },
      ],
      respondentList: ["Central Maine Power Company", "The Connecticut Light and Power Company", "Fitchburg Gas and Electric Light Company", "Green Mountain Power Corporation", "Maine Electric Power Company", "The Narragansett Electric Company", "New England Power Company", "New Hampshire Transmission, LLC", "NSTAR Electric Company", "Public Service Company of New Hampshire", "The United Illuminating Company", "Unitil Energy Systems, Inc.", "Vermont Electric Cooperative, Inc.", "Vermont Electric Power Company, Inc.", "Vermont Transco LLC", "Versant Power"],
    },
    {
      item: "E-12", rto: "NYISO", rtoFull: "New York Independent System Operator, Inc.", docket: "EL26-69-000", next: { what: "Comments on NYISO’s filing (ER27-517) and the New York Transmission Owners’ ER27-529 closed Dec 14. No FERC order yet." }, url: "e12", pdf: "orders/e-12-nyiso-el26-69-000.pdf",
      region: "New York State", cite: "195 FERC ¶ 61,216", pages: 119,
      respondents: "NYISO + 9 named New York transmission owners",
      // The Aug 14, 2026 order that stopped this docket's clock. Text committed at
      // sources/text/abeyance/ and quoted verbatim from it, never from the docket-sheet description.
      abeyance: {
        accession: "20260814-3068", cite: "196 FERC ¶ 61,130", kind: "letter order", issued: "2026-08-14",
        due: "2026-11-16", answers: "2026-12-16",
        granted: "NYISO, the New York Transmission Owners and the Non-Incumbent Transmission Owners",
        note: "Three motions from three groups, granted together. New York was the only region where the incumbent and non-incumbent transmission owners filed separately from each other and from the ISO.",
        src: ["abeyance0814", "elibrary0823"],
      },
      commishPages: { swett: 96, rosner: 100, see: 106, chang: 111, lacerte: 118 },
      status: "Largely outside the tariff today",
      unique: "NYISO is the tariff-gap case. It runs load interconnection for projects over 10 MW at ‘115 kV’ and above largely off-tariff: the study details, deposits, and assumptions sit in non-tariff documents, and its tariff ‘lacks a definition of large load’ as a category. With co-location reforms not expected until ‘2027,’ E-12 converts that off-tariff practice into show-cause issues: a 60-to-90-day study expectation, a new large-load definition with readiness requirements to deter speculation, and the only order’s express path to request a 90-day abeyance.",
      asks: [
        "How NYISO and its TOs will timely study transmission service: within 60 to 90 days of a request (P 44).",
        "Why a pro forma cost-recovery agreement is not necessary to ensure just and reasonable rates, or else propose one (P 89).",
        "A definition of ‘large load’ as a new category, with readiness requirements to deter speculative requests (P 64).",
      ],
      dir: [
        { t: "Timely study window", reform: "study", q: "how NYISO and/or the Transmission Owners will timely study (i.e., within 60-90 days of receiving the request) the provision of transmission service … on behalf of large loads", p: "P 44", pg: 31 },
        { t: "Define ‘large load’", reform: "registry", q: "it lacks a definition of large load, as a new category of load", p: "P 64", pg: 41 },
        { t: "Alternative transmission technologies", reform: "study", q: "require the evaluation of alternative transmission technologies in transmission service request studies … in all instances", p: "P 68", pg: 79 },
        { t: "Cost transparency", reform: "cost", q: "robust, accurate, and systematic provision of data on NYISO’s website in a single location … searchable and allows users to filter the data, regarding the cost for Network Upgrades", p: "P 73", pg: 47 },
        { t: "Proximate-generation service", reform: "proximate", q: "it lacks a generator interconnection study process and/or generator interconnection service to reflect an interconnection customer’s commitment … to limit the generating facility’s output", p: "P 121", pg: 72 },
      ],
      reg: [
        { t: "NYISO has load-interconnection procedures for projects > 10 MW at 115 kV+ (or ≥ 80 MW below 115 kV), but the order finds them only partially in the Tariff: study details, deposits, and assumptions sit in non-Tariff documents.", p: "PP 32, 46, 64", pg: 41, a: "115 kV" },
        { t: "It has no tariff definition of ‘large load’ as a category; the order asks it to set one, plus readiness requirements to deter speculative requests.", p: "P 64", pg: 41, a: "lacks a definition of large load" },
        { t: "NYISO already defines ‘BTM:NG Resource’ and ‘Host Load,’ but its model presumes a firm Host Load that does not participate in wholesale markets; the new directives attach to those definitions.", p: "PP 36, 96-97", pg: 58, a: "BTM:NG Resource" },
        { t: "NYISO is weighing co-location reforms but doesn’t expect to file tariff revisions until 2027, which FERC cites as why the § 206 proceeding is needed now.", p: "PP 36-37", pg: 28, a: "2027" },
        { t: "Unlike SPP, NYISO is not told to adopt HILLGA, though its Tariff may still be unjust and unreasonable without a tailored study process for proximate / co-located generation.", p: "P 123", pg: 79, a: "serving electrically proximate large load or large co-located load" },
      ],
      respondentList: ["Central Hudson Gas & Electric Corporation", "Consolidated Edison Company of New York, Inc.", "LS Power Grid New York Corporation I", "New York State Electric & Gas Corporation", "New York Transco LLC", "NextEra Energy Transmission New York, Inc.", "Niagara Mohawk Power Corp.", "Orange and Rockland Utilities, Inc.", "Rochester Gas and Electric Corporation"],
    },
  ];

  // Item E-2 (PJM co-location) — the order the six show cause orders build on, voted the same
  // June 18, 2026 meeting. It is NOT a §206 show cause order to an RTO; it is the order on rehearing,
  // clarification, compliance, and paper hearing in PJM's December 18, 2025 co-location proceeding
  // (193 FERC ¶ 61,217). Kept out of `dockets` (which is the six §206 orders) and rendered as its own
  // distinguished card. Every quote is verbatim in sources/text/orders/e-2-pjm-el25-49-002.txt at `pg`.
  const colocation = {
    item: "E-2", rto: "PJM", rtoFull: "PJM Interconnection, L.L.C.", track: "Co-location",
    docket: "EL25-49-002", url: "e2", pdf: "orders/e-2-pjm-el25-49-002.pdf",
    region: "Mid-Atlantic / 13 states + DC", cite: "195 FERC ¶ 61,209", pages: 278,
    respondents: "PJM + its transmission owners",
    kind: "Order on rehearing, clarification, compliance & paper hearing",
    status: "Finalizes PJM’s co-location services",
    unique: "E-2 is the order that finalizes PJM’s co-location framework. Voted the same morning as the six §206 orders, it closes the loop on the proceeding whose three new transmission services they extend. It resolves rehearing, clarification, a compliance filing, and a paper hearing on PJM’s December 18, 2025 co-location order (193 FERC ¶ 61,217, the order that created the framework). It modifies and sets that order aside in part, accepts PJM’s compliance filing only in part, and, most consequentially, establishes the just-and-reasonable rates, terms, and conditions for the three services a co-located load uses to take transmission service. They are Interim NITS (the interim non-firm bridge until the network upgrades are built), Firm Contract Demand (FCD, firm service), and Non-Firm Contract Demand (NFCD, curtailable). It also rewrites the retail behind-the-meter-generation netting rules (grandfathering existing participants for a three-year transition) and rejects PJM’s proposed cap tying required NFCD service to the co-located generator’s dedicated megawatts. Commissioner Chang concurs separately on the still-open ‘minimum charge’ cost-shift question.",
    asks: [
      "Rehearing & clarification: the December Order is modified and set aside in part; the clarification requests are granted in part and denied in part.",
      "Compliance: PJM’s compliance filing is accepted in part and rejected in part. A further compliance filing, and one from the PJM transmission owners, is due within 60 days to set the final Tariff terms. That date was Aug 17, 2026 and was extended on Aug 14 to Nov 16, 2026. PJM made a partial filing on Aug 17 anyway.",
      "Paper hearing: the Commission sets the just-and-reasonable rates, terms, and conditions for Interim NITS, FCD, and NFCD service.",
    ],
    dir: [
      { t: "One of three new co-location services", reform: "colo", q: "the Eligible Customer taking transmission service on behalf of the Co-Located Load takes one of three transmission services", p: "P 2", pg: 3 },
      { t: "Interim NITS", reform: "colo", q: "a new interim, non-firm transmission service available until all Network Upgrades necessary to provide the requested NITS are complete (Interim NITS)", p: "P 2", pg: 3 },
      { t: "Retail BTMG netting rewritten", reform: "colo", q: "the Behind the Meter Generation (BTMG) rules in the Tariff to be no longer just and reasonable, and the Commission directed PJM to submit in its compliance filing revisions to its Tariff to revise the retail BTMG netting rules and to implement a transition process for existing BTMG participants", p: "P 4", pg: 3 },
      { t: "Paper hearing sets the rates", reform: "cost", q: "we establish as just and reasonable certain rates, terms, and conditions for the new transmission services directed in the December Order", p: "Disposition", pg: 5 },
      { t: "December Order set aside in part", reform: "procedure", q: "we are modifying the discussion in the December Order and setting aside the order, in part", p: "FPA § 313(a)", pg: 5 },
    ],
    reg: [
      { t: "E-2 resolves rehearing of PJM’s December 18, 2025 §206 co-location order (193 FERC ¶ 61,217), the order that created the co-location framework whose new transmission services the other six orders extend.", p: "p. 2", pg: 2, a: "On December 18, 2025, the Commission issued an order in the show cause proceeding in Docket No. EL25-49-000" },
      { t: "On compliance, PJM must set the specific Tariff terms an Interconnection Customer in PJM seeking to serve Co-Located Load must follow to effectuate a Co-Location Arrangement.", p: "p. 3", pg: 3, a: "Interconnection Customer in PJM seeking to serve Co-Located Load must follow" },
      { t: "The Commission rejected PJM’s proposed NFCD ‘Maximum Facility Output’ limit, which would have tied required service to the megawatts of the co-located generator dedicated to the load.", p: "p. 271", pg: 271, a: "we reject PJM’s proposal" },
      { t: "On the ‘minimum charge’ question, the Commission majority found the record does not adequately substantiate either the need for an additional charge on co-located loads or how to calculate one, and declined to establish one at this time.", p: "p. 207", pg: 207, a: "does not adequately substantiate the need for an additional charge at this time" },
    ],
    // Only Commissioner Chang filed a separate statement on E-2 (the others did not write separately here).
    commish: { chang: { pg: 276, quote: "I write separately to address the Commission’s resolution of the “minimum charge” issue raised in my concurrence to the December Order", gist: "Chang is the lone separate writer on E-2. She concurs on the resolution of the ‘minimum charge’ question: the majority found the record did not yet substantiate either the need for an added charge on co-located loads that take little or no transmission service or how to calculate one. She says she stands ready to consider §205 filings or §206 complaints, including sua sponte action, if that cost shift actually appears." } },
  };

  const jurisdiction = [
    {
      h: "Transmission cost-shifting → FERC. Retail cost-shifting → states.",
      body: "The orders ‘act today to guard against cost shifting among transmission customers but leave to the states the responsibility to ensure that there is no cost shifting among retail customers.’ That bifurcation is the deal: FERC takes the wholesale/transmission side, states keep the retail side.",
      src: ["fercFS"],
    },
    {
      h: "No intrusion on state authority over generation or retail rates",
      body: "‘Nothing in today’s orders intrudes either on the authority of states to select, site, and permit generating resources or on the authority of state public utility commissions to set the rates, terms and conditions of retail sales of electricity.’ The DOE letter pre-builds the same defense across four legal theories anchored in New York v. FERC (535 U.S. 1) and Order No. 888, asserting jurisdiction over interconnection to transmission, not over retail sales or generation siting.",
      src: ["fercFS", "doe403"],
    },
    {
      h: "Existing agreements protected; transition time for pending ones",
      body: "The orders are ‘not intended to disrupt existing agreements that large loads have negotiated, or are in the process of negotiating, for the provision of transmission service,’ and direct RTOs/ISOs to ‘allow a reasonable amount of time to finalize agreements that are nearing completion when any tariff revisions are filed.’ This is the investor-certainty half of Chairman Swett’s ‘protect existing deals’ framing.",
      src: ["fercFS", "fercPR"],
    },
    {
      h: "30-day report contents",
      body: "The resource-adequacy report must include: any proposals under stakeholder consideration to address resource adequacy for new large loads; a detailed milestone schedule (e.g., stakeholder/board votes) with the estimated date of any FERC filing; and any ongoing processes aimed at increasing the pace of adding generating capacity in the region.",
      src: ["fercFS"],
    },
  ];

  const regional = [
    { h: "Different existing study processes", body: "RTOs/ISOs already differ in how they study transmission-service requests for large loads; some are mid-stream on stakeholder efforts addressing large-load proliferation. The orders meet each where it is.", src: ["fercFS"] },
    { h: "SPP: HILL & HILLGA", body: "SPP ‘stands out’ with its High Impact Large Load and High Impact Large Load Generation Assessment processes, expedited frameworks created to reliably serve massive new demand from loads like data centers and to study proximate generation.", src: ["fercFS"] },
    { h: "PJM: co-location on a separate track", body: "FERC addresses co-located loads in PJM in a separate proceeding, advancing it via Item E-2 on the same morning’s agenda (EL25-49).", src: ["fercFS", "fercSum"] },
    { h: "CAISO: no Order No. 888 service", body: "Transmission-service models differ, most notably CAISO, which does not offer traditional Order No. 888 transmission service.", src: ["fercFS"] },
    { h: "RTO/TO planning splits", body: "Roles and responsibilities for transmission planning are split differently among RTOs/ISOs and their transmission owners across regions, so FERC named the TOs as respondents too.", src: ["fercFS"] },
    { h: "Each RTO defines ‘large load’", body: "The orders leave room for each RTO/ISO to define large loads and to create region-particular operational requirements, and account for regional differences on cost transparency, study processes, and network upgrades.", src: ["fercFS"] },
  ];

  /* ---------------------------------------------------------------- TAB 3 */
  const comments = {
    docket: "RM26-4-000",
    url: "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=RM26-4-000",
    captured: "2026-06-24",
    filings: 423, total: 273, orgs: 201, interventions: 128, individuals: 15,
    peak: "Nov 21, 2025", peakN: 183, lastFiled: "2026",
    docsInventoried: 273, filesTotal: 281, attachments: 7, downloaded: 272, summarized: 9,
    note: "All 423 docket filings scraped from FERC eLibrary on 2026-06-24, with a document/attachment inventory for all 273 comments. 272 of the 273 comment bodies are downloaded and text-extracted (PDFs via fitz, DOCX via textutil; 4 image-only scans await OCR, 1 filing would not download); the 9 flagships below are read in full. Stakeholder buckets are keyword-derived and the per-camp notes are a provisional read. Audit trail and a validation tool live under sources/comments/.",
    buckets: [
      { label: "Transmission owners & utilities", n: 42, egs: ["Duke", "PG&E", "Eversource", "PSEG", "AEP", "Exelon"], note: "The largest camp; they back clearer large-load rules but want cost-recovery certainty and to keep load-interconnection authority with the transmission owners." },
      { label: "Generators, IPPs & developers", n: 37, egs: ["NRG", "Vistra", "LS Power", "AES", "Fervo", "Oklo"], note: "Favor co-location and proximate-generation pathways that lift the value of dispatchable and new generation (the ‘bring your own generation’ case)." },
      { label: "Data centers, hyperscalers & tech", n: 29, egs: ["Google", "Data Center Coalition", "Digital Energy Council", "Equinix", "Oracle"], note: "Push speed to power and flexible-load service, willing to curtail in exchange for faster, non-discriminatory interconnection." },
      { label: "State commissions", n: 27, egs: ["Maryland PSC", "Georgia PSC", "NY PSC", "NARUC", "OMS / OPSI / NESCOE"], note: "Guard state authority over retail rates and siting, and want the transparency to keep data-center costs off other retail customers." },
      { label: "Trade associations & power groups", n: 25, egs: ["WIRES", "APPA", "Large Public Power Council", "EEI", "co-ops"], note: "Mixed: transmission builders such as WIRES back the push, while public power and cooperatives want firm cost protections for their members." },
      { label: "Clean energy & storage", n: 16, egs: ["ACP", "SEIA", "Advanced Energy United", "Fluence"], note: "Support flexible-load service and grid-enhancing technologies, and want non-discriminatory access for storage and flexible resources." },
      { label: "Individuals", n: 15, egs: ["members of the public"], note: "Affordability and demand-reduction concerns from individual filers." },
      { label: "Consumer advocates", n: 14, egs: ["PA OCA", "Ohio Consumers’ Counsel", "Maryland OPC", "DE Public Advocate"], note: "Center residential ratepayers and press for strong cost causation so data-center load pays its own way." },
      { label: "Environmental & public interest", n: 13, egs: ["Sierra Club", "Public Citizen", "Center for Biological Diversity", "ELPC"], note: "Cost protection plus reliability; some, such as Public Citizen, press hardest toward pauses pending reliability review." },
      { label: "Industrial & large customers", n: 9, egs: ["IECA", "PJM Industrial Customer Coalition", "Steel Manufacturers", "U.S. Chamber"], note: "Want existing industrial load shielded from cost-shifting as data centers connect, with cost causation on the new load." },
      { label: "Think tanks & research", n: 9, egs: ["R Street", "Institute for Progress", "Cato", "ClearPath"], note: "Market-oriented: price grid access, reward flexibility, and avoid a single national rule across six unlike markets." },
      { label: "RTOs / ISOs", n: 7, egs: ["PJM", "MISO", "SPP", "CAISO", "ISO-NE", "NYISO"], note: "Describe their own existing processes and, for PJM and SPP, reforms already filed; they caution against a uniform rule that overrides regional design." },
      { label: "Demand response & flexible load", n: 7, egs: ["Voltus", "CPower", "Enchanted Rock", "Enel"], note: "Flexibility is the lever: expedited, curtailable service for loads that agree to limit withdrawals." },
      { label: "Elected officials", n: 6, egs: ["Sen. Markey et al.", "Senate Energy Cmte.", "Govs. Shapiro & Youngkin"], note: "Bipartisan ratepayer-protection pressure that households should not bear data-center-driven costs." },
      { label: "Reliability & market monitors", n: 4, egs: ["NERC", "PJM IMM", "SPP MMU"], note: "Large-load registration and reliability standards (NERC); cost-allocation and market-power oversight (the market monitors)." },
      { label: "Oil, gas & fuels", n: 3, egs: ["American Public Gas Assn.", "Chevron", "API"], note: "Fold natural-gas considerations and gas-fired co-location into the reforms." },
      { label: "Other / uncategorized", n: 10, egs: ["CTC Global", "Antora Energy", "State Water Project"], note: "A long tail the keyword pass did not slot: vendors, a state water project, and miscellaneous filers." },
    ],
    // Flagship comments downloaded and read in full; stance per reform category, with the audit chain
    // (eLibrary filing → downloaded file → sources/comments/summaries/<accession>.json).
    flagships: [
      { acc: "20251113-4000", filer: "U.S. Senator Edward J. Markey et al.", bucketLabel: "Elected officials", summary: "A senators’ letter urging FERC to act so households are not forced to bear data-center-driven costs, citing record PJM capacity prices and tens of billions in rate increases.", quote: "We write to urge the Federal Energy Regulatory Commission (FERC) to take immediate action to ensure that U.S. households are not forced to bear the costs of the growing nationwide demand for energy by data centers.", stances: { study: "silent", cost: "strong support", colo: "silent", flex: "silent", proximate: "silent" }, file: "2026-00005 Sen. Markey+ (incoming).pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251113-4000" },
      { acc: "20251119-5170", filer: "NRG Energy, Inc.", bucketLabel: "Generators / IPPs / developers", summary: "Supports the ANOPR’s principles but proposes five discrete changes; most notably pricing interconnection capacity through gas-pipeline-style ‘open seasons’ rather than first-come queues.", quote: "provide for the use of open seasons to expedite large load interconnections and to efficiently allocate interconnection capacity to such interconnections", stances: { study: "support", cost: "strong support", colo: "support", flex: "support", proximate: "support" }, file: "Comments of NRG Energy ... signed Travis Kavulla.docx", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251119-5170" },
      { acc: "20251121-5212", filer: "Maryland Public Service Commission", bucketLabel: "State commissions", summary: "Treats large-load interconnection as critically important amid unprecedented growth, baseload retirements, and slow new generation; backs reform while preserving state authority over retail rates and siting and protecting Maryland ratepayers.", quote: "The Maryland PSC urges the Commission to limit the scope of the proposed ANOPR and uphold the long-standing jurisdictional division between federal and state powers under the FPA.", stances: { study: "support", cost: "support", colo: "support", flex: "support", proximate: "support" }, file: "RM26-4 Large Load ANOPR - MDPSC Comments.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5212" },
      { acc: "20251121-5227", filer: "Industrial Customer Organizations (IECA, AF&PA, PJM ICC, Coalition of MISO Transmission Customers)", bucketLabel: "Industrial & large customers", summary: "A coalition of large industrial customers presses hardest on cost causation: large loads must bear the network-upgrade costs they trigger so existing industrial and other customers are not saddled with data-center-driven costs.", quote: null, stances: { study: "support", cost: "strong support", colo: "support", flex: "mixed", proximate: "support" }, file: "Industrial Joint Comments RM26-4.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5227" },
      { acc: "20251121-5242", filer: "PA Office of Consumer Advocate & DE Division of the Public Advocate", bucketLabel: "Consumer advocates", summary: "Speaking for utility consumers, the joint advocates back the reform but center residential ratepayers: data-center load should pay its own way through strong cost causation and transparency so households are not subsidizing it.", quote: null, stances: { study: "support", cost: "strong support", colo: "support", flex: "support", proximate: "mixed" }, file: "Joint Consumer Advocates (PA, DE) Comments.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5242" },
      { acc: "20251121-5301", filer: "Edison Electric Institute", bucketLabel: "Trade associations & power groups", summary: "The investor-owned utilities’ association supports standardizing large-load interconnection while keeping reliability and affordability central and recognizing utilities’ front-line role in integrating large loads.", quote: "The Commission should also endorse EEI members’ tested mechanisms to ensure that the costs of interconnecting large load customers do not burden other transmission customers in communities across our country.", stances: { study: "support", cost: "support", colo: "support", flex: "support", proximate: "support" }, file: "EEI Comments on DOE Large Load ANOPR.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5301" },
      { acc: "20251121-5506", filer: "American Clean Power Association", bucketLabel: "Clean energy & storage", summary: "The clean-energy and storage trade group backs timely, reliable, cost-effective large-load interconnection paired with the supply-side resources to serve it, and urges record development (including jurisdictional determinations) before any rule.", quote: "Load interconnection has historically been a state-jurisdictional issue, and any Federal action should be measured and carefully considered.", stances: { study: "support", cost: "support", colo: "support", flex: "strong support", proximate: "support" }, file: "ACP Large load comments FINAL.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5506" },
      { acc: "20251121-5511", filer: "PJM Interconnection, L.L.C.", bucketLabel: "RTOs / ISOs", summary: "Supports a nationwide ‘level playing field’ for large-load interconnection based on physical principles, but urges FERC to respect the outcomes of PJM’s own ongoing, expedited stakeholder processes rather than override regional design.", quote: "By creating a level playing field across the country, FERC and the Department of Energy can promote large load infrastructure decisions that are made based on physical principles as opposed to uneven regulatory frameworks.", stances: { study: "support", cost: "support", colo: "mixed", flex: "support", proximate: "support" }, file: "20251121-rm26-4-000.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5511" },
      { acc: "20251121-5539", filer: "Google LLC", bucketLabel: "Data centers, hyperscalers & tech", summary: "Frames timely large-load interconnection as central to the AI race and national security, and urges FERC to prioritize the reforms it can implement fastest: the ones that maximize existing infrastructure and reward flexibility to minimize grid strain.", quote: "Google urges the Commission to promptly and pragmatically prioritize the reforms that can be implemented most quickly and that will incentivize digital and energy infrastructure development in a manner that maximizes use of the existing infrastructure and minimizes strain on the grid.", stances: { study: "support", cost: "support", colo: "support", flex: "strong support", proximate: "support" }, file: "Comments of Google LLC.pdf", elibrary: "https://elibrary.ferc.gov/eLibrary/filelist?accession_Number=20251121-5539" },
    ],
  };

  /* ---------------------------------------------------------------- OVERVIEW */
  // The five concurring statements are attached to every order. THREE of five (Swett, Rosner, See) are,
  // in full, VERBATIM across all six (confirmed by a header-to-header full-statement diff against the
  // fuzzy matcher tools/verify-quotes.mjs already uses — not just the pre-selected quotes;
  // tools/verify-commish-tailoring.mjs re-runs this check as a permanent regression guard). The other two
  // are NOT fully verbatim, though the specific quotes chosen below still are: Chang's CAISO (E-10)
  // statement carries one extra footnote (additive, lives on that docket's own `commishAside` field —
  // see the E-10 docket entry and commishBlock() in app.js, since it augments her row rather than
  // replacing it), and LaCerte's statement systematically names the respondent RTO/TOs directly in
  // several sentences per order (verified by verifyLacerteSubstitution() in the same tool) — none of
  // which happen to be among his quotes below, so what's displayed remains accurate even though his
  // `sources.written` claim (unlike the other four) is not "verbatim in all six orders."
  const commissioners = [
    {
      key: "swett", name: "Laura V. Swett", role: "Chairman", short: "Why §206 instead of a rulemaking",
      quote: "FERC is no longer the sleepy, responsive agency of the past",
      quotePg: 87,
      gist: "Defends the procedure: six tailored show cause orders instead of one rule, because §206 is faster and more ‘legally durable.’ Points to rulemakings like Order Nos. 2023 and 2222 still not fully implemented years on, and notes the six markets cover nearly two-thirds of FERC-jurisdictional load.",
      sources: { written: "Concurring statement, 195 FERC ¶ 61,211 (PJM) pp. 84–88; verbatim in all six orders", spoken: "FERC open meeting, June 18, 2026 (youtube.com/watch?v=r7y-iDn-rkU, auto-caption)" },
      summary: "Swett frames the six orders as historic, urgent delivery on Secretary Wright's October 2025 charge, finding the status quo across the markets not good enough. He defends the choice of six tailored §206 show cause orders over a single rulemaking on two grounds: they fit each region's circumstances, and they move far faster than a NOPR (he points to Order Nos. 2023 and 2222 still not fully implemented years on). The six markets cover nearly two-thirds of FERC-jurisdictional load; he invites §205 filings and urges non-RTO regions to file too, leaving the door open to a future rule.",
      themes: [
        { name: "Historic, urgent delivery on the Secretary's charge", desc: "Casts the day as answering DOE Secretary Wright's October 2025 ANOPR directive, and ties the orders to a set of consumer- and market-facing goals.", quotes: [
          { t: "Today, we take historic action to push our country's electric markets and economy into the future—a future of fair cost allocation, unprecedented transparency for the American ratepayer, respect for states' rights, efficient markets and speed to power.", src: "written", pg: 84 },
          { t: "And now, through this suite of six orders, we deliver.", src: "written", pg: 84 },
          { t: "We promised some fireworks last month, and we are going to light the fuse today.", src: "spoken", at: "~3:00" } ] },
        { name: "The status quo is not good enough", desc: "The record shows most markets' existing rules are too slow and rigid to integrate large loads.", quotes: [
          { t: "The record prompted by the Secretary's ANOPR leaves no doubt that most of the markets (and their existing rules) are inherently slow and prohibitive of the dexterity necessary to adapt to and power societal evolution", src: "written", pg: 84 } ] },
        { name: "Tailored show-cause orders instead of a one-size-fits-all rule", desc: "Six individualized §206 proceedings fit each region's circumstances and let the markets propose fixes first.", quotes: [
          { t: "an approach that honors the ANOPR principles but accounts for widening regional variation may now be more efficient than a one-size-fits-all rule.", src: "written", pg: 85 },
          { t: "Individual show cause proceedings will allow the Commission to ensure that solutions to the problems the Secretary identified are tailored to the specific, varied circumstances and market constructs of each region.", src: "written", pg: 86 } ] },
        { name: "Speed over the years-long rulemaking path", desc: "Show-cause moves faster than notice-and-comment; he cites prior rules still not fully implemented years later.", quotes: [
          { t: "proceeding via individual show cause orders will allow the Commission to act more quickly than through traditional rulemaking.", src: "written", pg: 86 } ] },
        { name: "Two-thirds of load now; an open door for the rest", desc: "Starts with the six RTO/ISO markets but invites §205 filings and encourages non-RTO regions to act, without foreclosing a future rule.", quotes: [
          { t: "The six markets together cover nearly two-thirds of load subject to Commission-jurisdictional rates, and therefore focusing initially on those regions is a prudent first step.", src: "written", pg: 87 },
          { t: "I encourage transmission providers and other stakeholders outside RTO/ISO regions to make individual filings to address the issues we discuss today.", src: "written", pg: 87 },
          { t: "FERC is no longer the sleepy, responsive agency of the past—our country cannot afford for it to be.", src: "written", pg: 87 } ] },
      ],
    },
    {
      key: "rosner", name: "David Rosner", role: "Commissioner", short: "Four pillars",
      quote: "Bring Your Own New Generation",
      quotePg: 93,
      gist: "Frames the orders as four pillars: protecting consumers, safeguarding reliability, enhancing transparency, fostering innovation. Stresses Cost Recovery Agreements so a data center that never shows up can’t shift costs onto residential customers, grid-enhancing technologies, and ‘Bring Your Own New Generation’ modeled on SPP’s HILLGA.",
      sources: { written: "Concurring statement, 195 FERC ¶ 61,211 (PJM) pp. 90–98; verbatim in all six orders", spoken: "FERC open meeting, June 18, 2026 (youtube.com/watch?v=r7y-iDn-rkU, auto-caption)" },
      summary: "Rosner organizes the orders around four pillars: protecting consumers, safeguarding reliability, enhancing transparency, and fostering innovation. He leads with Cost Recovery Agreements so residential customers are not left paying for infrastructure built for a data center that never arrives, pushes grid-enhancing technologies and curbs on speculative interconnection requests, and frames flexible transmission service and Bring Your Own New Generation (modeled on SPP's HILLGA) as the innovation that connects load faster and cheaper. He calls the states essential partners and urges §205 filings inside and outside the RTOs.",
      themes: [
        { name: "Protecting consumers: Cost Recovery Agreements", desc: "Mandatory agreements make a large load, not other customers, bear the cost of infrastructure built to serve it if it never materializes.", quotes: [
          { t: "if new infrastructure is built to accommodate a data center, and that data center doesn't show up, residential customers are not left on the hook to pay the costs.", src: "written", pg: 91 },
          { t: "if new transmission infrastructure is built to serve a data center and that data center doesn't show up, other customers, especially regular consumers, will not be on the hook for those costs. Period.", src: "spoken", at: "~21:00" } ] },
        { name: "Safeguarding reliability", desc: "Study procedures and operational requirements should reflect large loads' novel characteristics and reliability impacts.", quotes: [
          { t: "They help ensure that RTO/ISOs use study procedures and operational requirements that reflect large loads' unique characteristics and the reliability impacts of connecting them to the grid.", src: "written", pg: 91 } ] },
        { name: "Enhancing transparency and deterring speculation", desc: "Make each upgrade's cost and beneficiary public, and add escalating readiness requirements to weed out speculative requests.", quotes: [
          { t: "if a Network Upgrade is built to connect a large load to the grid, consumers should know who that upgrade was built for and what it cost.", src: "written", pg: 92 },
          { t: "we target speculative projects by establishing escalating readiness requirements for distinct phases of the study process to deter duplicative or speculative requests for transmission service.", src: "written", pg: 92 } ] },
        { name: "Fostering innovation: flexible service and BYONG", desc: "Non-firm service for loads willing to curtail, plus studying electrically proximate load and generation together: Bring Your Own New Generation, modeled on SPP's HILLGA.", quotes: [
          { t: "To add new supply to the grid, we must create incentives for “Bring Your Own New Generation.”", src: "written", pg: 93 },
          { t: "today's orders direct other regions to follow SPP's lead in ways that work for them.", src: "written", pg: 94 },
          { t: "We need new generation of all kinds which means we need to make bring your own new generation.", src: "spoken", at: "~31:00" } ] },
        { name: "States are essential partners; file under §205", desc: "Respects the federal-State jurisdictional line and urges RTOs and non-RTO utilities alike to bring §205 proposals.", quotes: [
          { t: "States are essential partners in this work.", src: "written", pg: 94 },
          { t: "today's orders invite RTO/ISOs to respond by submitting proposals under FPA section 205.  I cannot encourage this enough.", src: "written", pg: 94 } ] },
      ],
    },
    {
      key: "see", name: "Lindsay S. See", role: "Commissioner", short: "Federalism + affordability",
      quote: "affordability must be at the forefront as we protect consumers",
      quotePg: 99,
      gist: "Two themes: large-load interconnection is a shared federal-State responsibility, so the orders should support state efforts rather than override them; and affordability must stay central. Pushes alternative transmission technologies to hold down network-upgrade costs and asks states what cost data they actually need.",
      sources: { written: "Concurring statement, 195 FERC ¶ 61,211 (PJM) pp. 98–103; verbatim in all six orders", spoken: "FERC open meeting, June 18, 2026 (youtube.com/watch?v=r7y-iDn-rkU, auto-caption)" },
      summary: "See highlights two principles she says must stay central: large-load interconnection is a shared federal-State responsibility, so the orders should support State efforts rather than override them; and affordability must stay at the forefront. She presses alternative transmission technologies to hold down network-upgrade costs, asks the States what cost data they actually need, and frames the duty to assign costs to those who cause them as core customer protection.",
      themes: [
        { name: "New circumstances require adapting the grid", desc: "The pace and scale of large loads change operations, planning, and cost allocation faster than existing systems were built for.", quotes: [
          { t: "The pace and scale of emerging large loads create new circumstances that require us to adapt in how we build and manage the grid.", src: "written", pg: 98 },
          { t: "there is no substitute for getting out of the office to see what it actually takes to get steel in the ground", src: "spoken", at: "~37:00" } ] },
        { name: "A shared federal-State responsibility: support, don't override", desc: "Use FERC's authority on the parts it owns while respecting and aiding the States, whose role is statutorily preserved.", quotes: [
          { t: "exercising our authority fully without hamstringing our regulatory and industry partners means respecting the States.", src: "written", pg: 99 },
          { t: "Our action today is designed to support further State efforts in this urgent and fast-moving space, not override them.", src: "written", pg: 99 } ] },
        { name: "Affordability at the forefront", desc: "Protect consumers from unnecessary costs as demand rises, and get States the cost information they need.", quotes: [
          { t: "affordability must be at the forefront as we protect consumers from unnecessary costs in a time of rising demand.", src: "written", pg: 99 } ] },
        { name: "Alternative transmission technologies to hold costs down", desc: "ATTs can cut large-load network-upgrade costs; providers choosing traditional upgrades must justify why ATTs would not be cheaper or faster.", quotes: [
          { t: "if the transmission provider opts for traditional network upgrades, they must demonstrate why ATTs are not feasible or would not result in lower costs or a faster timeline for the large load interconnection customer.", src: "written", pg: 100 } ] },
        { name: "Assign costs to who causes them", desc: "Reaffirms cost responsibility: jurisdictional costs fall on the customers who drive or benefit from upgrades, not on families and small businesses.", quotes: [
          { t: "we reaffirm our responsibility to assign jurisdictional costs to the customers who drive or benefit from grid upgrades, not shift them onto families and small businesses.", src: "written", pg: 100 } ] },
      ],
    },
    {
      key: "chang", name: "Judy W. Chang", role: "Commissioner", short: "Records & cost causation",
      quote: "The FPA is fundamentally a customer protection statute",
      quotePg: 104,
      gist: "Focuses on building records that survive review under §206’s ex parte limits, calling the FPA ‘fundamentally a customer protection statute.’ Warns that cost-recovery agreements ‘untethered from any assessment of the actual cost’ of serving a load may not protect other customers, and notes the orders deliberately don’t assert the ANOPR’s broadest jurisdictional theory.",
      sources: { written: "Concurring statement, 195 FERC ¶ 61,211 (PJM) pp. 103–109; verbatim in all six orders except one CAISO-specific footnote (E-10 p. 111)", spoken: "FERC open meeting, June 18, 2026 (youtube.com/watch?v=r7y-iDn-rkU, auto-caption); remarks deferred to the written statement" },
      summary: "Chang focuses on procedure and customer protection. Because the Commission is acting through individual §206 show-cause proceedings rather than a rulemaking, she stresses the record in each region must be thorough, and §206's ex parte limits make that harder. She calls the FPA fundamentally a customer-protection statute and warns that cost-recovery agreements untethered from the actual cost of service may not protect other customers. She flags that extending the PJM co-location transmission services departs sharply from Order No. 888 and must not create reliability risks, backs requiring evaluation of alternative transmission technologies, and notes the orders deliberately stop short of the ANOPR's broadest jurisdictional theory.",
      themes: [
        { name: "Restraint on jurisdiction; collaborate with the States", desc: "The orders deliberately do not assert the ANOPR's broadest jurisdictional theory, to ease state concerns about federal encroachment.", quotes: [
          { t: "The Commission does not pursue the broad assertion of jurisdictional authority contemplated in the Advanced Notice of Proposed Rulemaking, which I hope assuages concerns raised by our state colleagues that the Commission ought not encroach upon matters properly left to their jurisdiction.", src: "written", pg: 103 } ] },
        { name: "Build actionable records under §206's ex parte limits", desc: "Acting case-by-case (not by rulemaking) triggers ex parte restrictions, so a complete regional record matters even more.", quotes: [
          { t: "the Commission needs active participation from interested stakeholders to develop thorough records in each region.", src: "written", pg: 104 },
          { t: "the issues addressed by these orders will be subject to ex parte restrictions across the RTOs/ISO regions", src: "written", pg: 104 } ] },
        { name: "The FPA is a customer-protection statute", desc: "Guards against cost shifts; warns that revenue-contribution agreements untethered from actual cost may not protect other customers.", quotes: [
          { t: "The FPA is fundamentally a customer protection statute", src: "written", pg: 104 },
          { t: "bilateral agreements that simply provide transmission revenue contributions untethered from any assessment of the actual cost of providing transmission service induced by individual large loads may be insufficient to adequately protect other customers against unjustified cost shifts.", src: "written", pg: 105 } ] },
        { name: "New transmission services depart sharply from Order No. 888", desc: "Extending the PJM co-location services runs the system tighter and must be weighed against reliability risk.", quotes: [
          { t: "These new transmission services represent a fundamental paradigm shift from the traditional network service and point-to-point transmission service models established in Order No. 888 that have been used across the country for the last three decades.", src: "written", pg: 107 },
          { t: "the Commission and grid operators must also be careful not to implement changes that create unforeseen reliability risks.", src: "written", pg: 107 } ] },
        { name: "Require evaluation of alternative transmission technologies", desc: "Each tariff is preliminarily unjust and unreasonable for lacking provisions that require considering ATTs to cut cost or time.", quotes: [
          { t: "each RTO/ISO's tariff is unjust and unreasonable because the tariff lacks clear and consistent provisions requiring the evaluation of alternative transmission technologies as potential solutions to accommodate an Eligible Customer's request for transmission service on behalf of a large load.", src: "written", pg: 107 } ] },
      ],
    },
    {
      key: "lacerte", name: "David LaCerte", role: "Commissioner", short: "Jurisdictional hardball",
      quote: "I am prepared to play jurisdictional hardball, if needed",
      quotePg: 113,
      gist: "The sharpest tone. Invites region-specific §205 proposals and offers operators the ‘first pen,’ but says he is ‘prepared to play jurisdictional hardball’: if they don’t file real fixes, FERC will ‘dictat[e] the solutions for you.’ Ties the orders to state Ratepayer Protection Pledges.",
      sources: { written: "Concurring statement, 195 FERC ¶ 61,211 (PJM) pp. 111–114; the passages quoted below are verbatim in all six orders, but the statement as a whole is not: LaCerte names the respondent RTO/TOs directly in several other sentences per order (e.g. \"I expect PJM to design proposals\" becomes \"I expect CAISO and/or the Participating Transmission Owners to design proposals\" in E-10; confirmed by tools/verify-commish-tailoring.mjs's verifyLacerteSubstitution check)", spoken: "FERC open meeting, June 18, 2026 (youtube.com/watch?v=r7y-iDn-rkU, auto-caption); remarks deferred to the written statement" },
      summary: "LaCerte strikes the sharpest tone. He frames the moment as an inflection point and offers the RTOs the first wielder of the pen under §205 to bring region-specific fixes, with flexibility on timing, but says that freedom comes with responsibility. If they do not file adequate proposals, he is prepared to play jurisdictional hardball and FERC will dictate the solutions. He backs deploying alternative transmission technologies now and asks state commissions to ensure their retail tariffs insulate ratepayers from data-center cost impacts.",
      themes: [
        { name: "An inflection point that outpaces the system", desc: "Large-load growth is faster than the grid can handle; the orders choose decisive change over gridlock and half-measures.", quotes: [
          { t: "We are at an inflection point in the history of American energy infrastructure.", src: "written", pg: 111 },
          { t: "The extraordinary and rapid growth of large loads in RTOs and ISOs is faster than the current system can handle.", src: "written", pg: 111 },
          { t: "every gambler knows that the secret to surviving is knowing what to throw away and knowing what to keep.", src: "written", pg: 112 } ] },
        { name: "Use alternative transmission technologies now", desc: "Deploy ATTs to free up existing capacity, speed interconnection, lower costs, and help prevent cost shifting.", quotes: [
          { t: "I also support the use of alternative transmission technologies to unlock every megawatt of existing capacity from our current transmission system.  We have the technology.  We should use it now", src: "written", pg: 111 } ] },
        { name: "First wielder of the pen, but responsibility comes with it", desc: "§205 lets the regions write the first proposal with flexibility on timing; that freedom carries an obligation to file real fixes.", quotes: [
          { t: "By inviting you to proceed under FPA section 205, we are giving you significant perks:  the benefits of first wielder of the pen", src: "written", pg: 113 },
          { t: "But such freedom comes with great and concomitant responsibility.", src: "written", pg: 113 } ] },
        { name: "Prepared to play jurisdictional hardball", desc: "If a region does not file an adequate §205 proposal, FERC will use its broad transmission jurisdiction and impose the remedy itself.", quotes: [
          { t: "I am prepared to play jurisdictional hardball, if needed.", src: "written", pg: 113 },
          { t: "any failure on your end to provide a sufficient FPA filing or filings to address the large-load-related concerns that we have identified will result in the Commission dictating the solutions for you.", src: "written", pg: 114 } ] },
        { name: "Ratepayer protection through region-specific tariffs", desc: "Asks state commissions to insulate ratepayers from data-center cost impacts, and favors tailored proposals over top-down mandates.", quotes: [
          { t: "ensure their large load retail tariff provisions insulate ratepayers from the negative impacts of data center growth.", src: "written", pg: 111 },
          { t: "not through top-down, one-size-fits-all mandates, but through consideration of region-specific proposals.", src: "written", pg: 112 } ] },
      ],
    },
  ];

  /* ------------------------------------------------ file / follow the dockets */
  const participate = {
    intro: "Each proceeding is open on the public record. Interventions, comments, and protests are filed in the relevant docket via FERC Online; anyone can follow filings in eLibrary or eSubscription. Reference the exact docket number on every submission.",
    // per-docket eLibrary docket-sheet links (enter the docket number if a link 404s on a new docket)
    dockets: [
      { item: "E-2", rto: "PJM co-location", docket: "EL25-49-002" },
      { item: "E-7", rto: "PJM", docket: "EL26-67-000" },
      { item: "E-8", rto: "MISO", docket: "EL26-70-000" },
      { item: "E-9", rto: "SPP", docket: "EL26-68-000" },
      { item: "E-10", rto: "CAISO", docket: "EL26-71-000" },
      { item: "E-11", rto: "ISO-NE", docket: "EL26-72-000" },
      { item: "E-12", rto: "NYISO", docket: "EL26-69-000" },
      { item: "ANOPR", rto: "DOE §403 rulemaking", docket: "RM26-4-000" },
    ],
    docketSheet: function (n) { return "https://elibrary.ferc.gov/eLibrary/docketsheet?docket_number=" + encodeURIComponent(n); },
    links: [
      { label: "RM26-4 participation hub", url: "https://www.ferc.gov/rm26-4", note: "FERC’s “how to participate” page for the ANOPR docket." },
      { label: "eComment", url: "https://ferconline.ferc.gov/eComment.aspx", note: "Short, text-only comments; no account needed." },
      { label: "eFiling", url: "https://ferconline.ferc.gov/eFiling.aspx", note: "Documents/attachments; interventions, protests, comments. Requires eRegister." },
      { label: "eLibrary docket search", url: "https://elibrary.ferc.gov/eLibrary/search", note: "Read every filing in a docket." },
      { label: "eSubscription", url: "https://ferconline.ferc.gov/eSubscription.aspx", note: "Email alerts when a docket gets a new filing." },
      { label: "Office of Public Participation", url: "https://www.ferc.gov/OPP", note: "Help navigating the process · opp@ferc.gov · 202-502-6595." },
    ],
  };

  // Section IV "Briefing Questions" — the questions each show cause order directs the RTO/ISO to brief.
  // Templated across the six orders (each `v` verified verbatim in every applicable order's text); only
  // the page and SPP's omission differ. SPP already has the proximate-generation process (HILLGA), so its
  // order does not pose that question. `t`/`d` are the curator's plain-language label + gloss, not quotes.
  const briefing = {
    questions: [
      { id: "arrangements", t: "Protecting existing commercial arrangements", d: "A reasonable implementation period and time to finalize deals already signed or nearing completion, so the new rules don't disrupt them.", v: "what would be a reasonable implementation period to ensure minimal disruption to such existing commercial arrangements" },
      { id: "planning", t: "Planning impact of flexible transmission services", d: "How the proposed flexible (curtailable) large-load services would affect regional and local transmission planning.", v: "what, if any, potential impacts on regional and local transmission planning would arise from the introduction of the new transmission services discussed herein" },
      { id: "costshift", t: "Cost-shift protections", d: "Agreement structures, a minimum level of cost recovery, and financial security so large-load network-upgrade costs aren't shifted onto other customers.", v: "without the inclusion of cost shifting protections" },
      { id: "att", t: "Alternative transmission technologies", d: "Whether the tariff must require evaluating ATTs (e.g., dynamic line ratings, reconductoring) before selecting traditional network upgrades.", v: "requiring the evaluation of alternative transmission technologies" },
      { id: "proximate", t: "Generator interconnection for proximate / co-located load", d: "Market participation, mitigation, and resource-adequacy treatment for generation serving electrically proximate or co-located large load.", v: "to seek generator interconnection service" },
    ],
    pages: { "E-7": 69, "E-8": 73, "E-9": 51, "E-10": 75, "E-11": 74, "E-12": 78 },
    omit: { "E-9": ["proximate"] },
  };

  // The §206 procedural clock. All six show cause orders (E-7 to E-12) run the SAME clock from the
  // June 18, 2026 issuance; the periods are quoted from each order's ordering paragraphs (see
  // sources/orders-extract.json → deadlines), and the calendar dates are DERIVED (business-day-adjusted)
  // and attributed to the National Law Review analysis (SOURCES.natlaw). Statuses are computed in the
  // browser against today's date, NOT from confirmed eLibrary filings — this tracks the schedule, not who
  // has filed. Confirm any date in the order before relying on it.
  const procedural = {
    issued: "2026-06-18",
    issuedLabel: "June 18, 2026",
    source: "natlaw",
    basis: "All six §206 orders run one clock from the June 18, 2026 issuance. The periods are stated in each order’s ordering paragraphs; the calendar dates are derived and business-day-adjusted (National Law Review). Status is computed from today’s date and the schedule. It does not show who has filed; the filings table below does.",
    steps: [
      { id: "intervene", label: "Motions to intervene", date: "2026-07-09", period: "21 days from issuance", cite: "Ordering ¶ (D) · Rule 214", desc: "Notices of intervention or motions to intervene in the six proceedings are due." },
      { id: "report", label: "Generation-adequacy report", date: "2026-07-20", dateNote: "30 days (Jul 18) rolled to the next business day", period: "30 days from issuance", cite: "Ordering ¶ (C)", desc: "Each RTO/ISO files an informational report on how it will ensure adequate generation to serve existing and new large loads." },
      { id: "rehearing", label: "Requests for rehearing", date: "2026-07-20", dateNote: "statutory 30 days (Jul 18) rolled to the next business day", period: "30 days from issuance", cite: "FPA § 313(a)", desc: "Statutory deadline to seek rehearing of the June 18 orders before a court appeal." },
      { id: "abeyance", label: "Abeyance requests", date: "2026-08-03", dateNote: "45 days (Aug 2) rolled to the next business day", period: "45 days from issuance", cite: "All six orders (e.g., E-12 P 42)", desc: "Deadline in each of the six orders to request full or partial abeyance (up to 90 days) of the proceeding. FERC says it will not grant abeyances reflexively and views extension requests with great disfavor." },
      { id: "showcause", label: "Show cause or file tariff changes", date: "2026-08-17", period: "60 days from issuance", cite: "Ordering ¶ (B)", desc: "Each RTO/ISO and its Transmission Owners must show cause why the tariff remains just and reasonable, or file remedial tariff changes.", // `date` stays the order’s own arithmetic (issuance + 60 days); `revised` is what actually governs now.
        revised: { date: "2026-11-16", by: "abeyance orders 196 FERC ¶ 61,128 to 61,133 (Aug 14, 2026)", note: "All six proceedings held in abeyance in full on Aug 14, three days before this deadline. Responses reset to Nov 16, 2026, except SPP, which asked for 95 days rather than 90 and is due Nov 20. A respondent that instead makes its FPA §205 filing by the reset date has its obligation to respond suspended.", src: ["abeyance0814"] } },
      { id: "response", label: "Response window opens", date: null, dateNote: "30 days after each RTO’s 60-day filing lands", period: "filing + 30 days", cite: "Ordering ¶ (E)", desc: "Interested entities may respond on whether the tariff remains just and reasonable and, if not, what replacement rates to implement. Opens once the show-cause/tariff filing is made.", // `date` stays null because the ORDER leaves this window relative to each filing. The abeyance orders
        // then fixed an actual date, which `revised` carries: without it the board has no dated step after
        // Nov 16 and the masthead’s "next deadline" chip goes blank the day the show-cause date passes.
        revised: { date: "2026-12-16", by: "abeyance orders 196 FERC ¶ 61,128 to 61,133 (Aug 14, 2026)", note: "The abeyance orders set answers to the show-cause responses for Dec 16, 2026, and Dec 21 in SPP’s docket, rather than leaving the window relative to each filing. A respondent that instead makes an FPA §205 filing has no response for anyone to answer, so this window may not open in every docket.", src: ["abeyance0814"] } },
    ],

    // ---- Per-RTO filing matrix (news-tracks-plan.md Feature B) -------------------------------
    // The board above tracks the SCHEDULE; this tracks the OBSERVATIONS. They rest on different
    // evidence and must not be conflated: a date passing is arithmetic, a filing landing is a fact
    // somebody had to go and check.
    //
    // Only observations are stored. Every other cell is DERIVED from the clock at render time
    // (`upcoming` before the step's date, `none-observed` after), so a matrix left sitting still can
    // never harden into a false "nothing was filed" claim, and no status needs re-hand-editing as
    // dates roll past. `steps` names the columns, by procedural.steps id.
    //
    //   filed-verified — accession seen on eLibrary. Requires `accession` + `verified_at`.
    //   filed-reported — credible press or first-party RTO channel only. Requires `src`.
    //   signaled       — the entity announced intent; nothing on the docket yet. Requires `src`.
    //   none-observed  — derived: the deadline passed and our checks found nothing.
    //   upcoming       — derived: the deadline has not arrived yet.
    //
    // As of the 2026-08-03 sweep every `report` and `abeyance` cell is `filed-verified`: eLibrary's
    // Cloudflare gate was crossed in an authenticated browser session (sources.elibrary0803) and each
    // accession below was read directly off its own docket sheet. Keep a respondent's filed answer
    // separate from another respondent’s intention to file under section 205.
    filings: {
      asOf: "2027-01-01",
      steps: ["report", "abeyance", "showcause"],
      note: "Observed filings only. An empty cell means our checks found nothing, which is not proof nothing was filed. Every report and abeyance cell below is confirmed against its own eLibrary accession. Every abeyance motion was GRANTED on Aug 14, 2026, so the show-cause column is upcoming again, now against Nov 16 (Nov 20 for SPP) rather than Aug 17; each cell's gist carries the granting order's accession and reporter citation. A show-cause cell marked Signaled rests on the respondent's own written statement of what it will file (its source is cited in the cell), not on anything observed on the docket. Every show-cause response so far was filed in a new §205 docket, not in the show cause docket, and is marked Filed here because the respondent says it answers its order: ISO-NE on Nov 13 (ER27-484-000), PJM, MISO, CAISO and NYISO on Nov 16, and SPP on Nov 18 and 19. Their transmittal letters were read as they arrived, and every sheet was read again on Nov 28. Morongo’s Aug 12 answer in CAISO’s docket remains on file.",
      rows: [
        // --- show-cause column: what respondents have put in writing about Nov 16 (2026-10-19) ---------
        {
          docket: "EL26-67-000", step: "showcause", status: "filed-verified", date: "2026-11-16",
          plain: "PJM proposes to study new power plants and very large new electricity users, such as data centers, together in one 12-month process, which PJM says is half the time it takes now. These users would have to sign an agreement covering grid upgrade costs and commit to minimum payments. Some could start sooner by accepting power that can be interrupted. Large computing sites would also have to stay connected through brief grid disturbances.",
          gist: "PJM filed under §205 in two new dockets: ER27-531-000, a 12-month Fast Energization Process studying generators and large loads together, three new transmission services, a 50 MW cap on netting behind-the-meter generation and refiled co-location compliance changes; and ER27-522-000, ride-through and operating requirements for large computational loads. PJM asks FERC to close the section 206 side of the order. The PJM Transmission Owners filed separately in ER27-520-000: rates for the new services, a cost recovery agreement with a minimum commitment of 80% to 100% of a firm-service benchmark, and a 15-year zonal allocation of Fast Energization upgrade costs.",
          src: ["esearch1117", "pjmtos1116", "elibrary1117"], accession: "20261116-5340", reader: "filing-er27-531-pjm-large-loads", verified_at: "2026-11-17",
        },
        {
          docket: "EL26-72-000", step: "showcause", status: "filed-verified", date: "2026-11-13",
          plain: "New England’s grid operator proposes rules for new electricity users of 50 megawatts or more, such as data centers. They could get temporary service while grid upgrades are built, but their power could be cut back when local prices go above $250 per megawatt-hour. The region’s power line owners say the proposed payment agreement is not enough on its own to protect other customers.",
          gist: "ISO-NE, the NEPOOL Participants Committee and the transmission owners filed large-load tariff revisions under §205 in a new docket, ER27-484-000, and asked FERC to end the show cause case. Comments are due Dec 4; a Nov 24 motion asks for Jan 14, 2027. The EL26-72 sheet itself shows nothing from a party since.",
          src: ["isone1113", "cnf1113", "elibrary1115", "pioext1124", "elibrary1128"], accession: "20261113-5007", reader: "filing-er27-484-isone-large-loads", verified_at: "2026-11-15",
        },
        {
          docket: "EL26-70-000", step: "showcause", status: "filed-verified", date: "2026-11-16",
          plain: "MISO wants to study the effect on the grid before a very large new electricity user, such as a data center, connects. This would apply to new users of 50 megawatts or more. The utility or other company applying on the user’s behalf would pay a $250,000 fee that is not refunded and sign an agreement to pay for the grid upgrades the project needs. MISO says this keeps those costs off other customers.",
          gist: "MISO and its transmission owners filed under §205 in a new docket, ER27-526-000: a Large Load Project Review study process, two cost recovery agreements, a large-load dashboard and two new services, asking for a Feb 14, 2027 effective date and a 30-day comment period. A separate MISO filing, ER27-527-000, creates GRITS, a permanent firm and non-firm contract demand service that MISO says cannot start before Jan 1, 2029. MISO says these and its earlier LARS, zero-injection and reliability-requirements filings answer the show cause order.",
          src: ["esearch1117"], accession: "20261116-5323", reader: "filing-er27-526-miso-large-loads", verified_at: "2026-11-17",
        },
        {
          docket: "EL26-71-000", step: "showcause", status: "filed-verified", date: "2026-11-16",
          plain: "California’s grid operator proposes rules for electricity users of 50 megawatts or more at one site, such as data centers. Users that can cut back when asked could connect before grid upgrades are finished. Deposits and the question of who pays for upgrades are left to the companies that own the power lines, which filed their own rules.",
          gist: "CAISO filed under §205 in a new docket, ER27-506-000 (refiled the same day under a different filing code as ER27-532-000): a 50 MW large-load definition, disclosure of co-located load by generators and a Flexible Interim Load Interconnection service, effective Feb 16, 2027; comments on ER27-532 are due Dec 16. Fifteen California transmission owners, among them SCE, PG&E and SDG&E, filed their own tariff revisions in separate dockets, where deposits, security and cost recovery sit; only CAISO’s letter was read. FERC moved comments on the SCE, PG&E and SDG&E filings to Dec 16 on Nov 25. Three owners also filed letters in EL26-71 itself on Nov 16: SCE and DCR Transmission point to their own dockets (ER27-508 and ER27-512), and Startrans says its tariff needs no change because it administers no transmission service. Earlier, on Aug 12, Morongo Transmission answered that its own tariff needs no change because it has no end-use customers (20260812-5158).",
          src: ["esearch1117", "cnf1116", "cnf1118", "ext1125", "caisoltrs1116"], accession: "20261116-5179", reader: "filing-er27-506-caiso-large-loads", verified_at: "2026-11-17",
        },
        {
          docket: "EL26-68-000", step: "showcause", status: "filed-verified", date: "2026-11-18",
          plain: "A new or growing electricity user can force upgrades to the grid. SPP wants to limit how much of that cost is shared among its customers: up to $500,000 for each megawatt requested, and never more than $25 million. The company that asked for the connection would pay the rest, over as long as 40 years, and put up a financial guarantee in case it defaults. SPP also proposes operating rules for very large users and a service for those that can cut back.",
          gist: "SPP filed under §205 in three new dockets, two days before its Nov 20 deadline: High Impact Large Load transmission service and operating rules (ER27-559-000, Nov 18, effective Feb 16, 2027), a Load Safe Harbor Limit of $500,000 per MW with a $25 million cap on upgrade costs spread to all customers (ER27-577-000, Nov 19), and Price Adaptive Load Service, a non-firm dispatchable-demand service (ER27-578-000, Nov 19). It asks FERC to consider the three, together with a response in EL26-68 itself on co-location rates, as its response; a Nov 24 motion says SPP served that piece on the parties on Nov 20, with answers due Dec 21, and it was not on the public EL26-68 sheet on Dec 11. On Dec 1 FERC moved comments on all three to Jan 5, 2027.",
          src: ["spp1118", "spp1119lshl", "spp1119pals", "cnf1119", "cnf1120", "ceaext1124", "elibrary1128"], accession: "20261118-5252", reader: "rec-20261118-5252", verified_at: "2026-11-21",
        },
        {
          docket: "EL26-69-000", step: "showcause", status: "filed-verified", date: "2026-11-16",
          plain: "New York’s grid operator proposes a new way to study and connect very large electricity users such as data centers, which would take about 18 to 24 months. Users could take guaranteed service, or a kind that is cut off when local prices reach $200 per megawatt-hour. The state’s utilities filed separate rules on who pays for grid upgrades.",
          gist: "NYISO filed under §205 in a new docket, ER27-517-000: Large Load Integration Procedures, Firm and Non-Firm Withdrawal Service instead of the three PJM-style services, and curtailment of non-firm service at a $200/MWh local price. It asks FERC to keep the show cause case in abeyance and end it for NYISO on acceptance. Comments are due Dec 14: FERC’s Nov 16 notice said Dec 7 and a Nov 18 errata notice corrected it. NYISO had asked for 28 days. The New York Transmission Owners (ER27-529-000) and LS Power Grid New York (ER27-518-000) filed cost recovery terms separately; those two were not read.",
          src: ["esearch1117", "cnf1116", "errata1118"], accession: "20261116-5282", reader: "filing-er27-517-nyiso-large-loads", verified_at: "2026-11-17",
        },
        {
          docket: "EL26-67-000", step: "report", status: "filed-verified", date: "2026-07-20",
          gist: "PJM's informational filing on regional resource adequacy in compliance with the show-cause order.",
          src: ["elibrary0803"], accession: "20260720-5203", reader: "report-el26-67-pjm", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-68-000", step: "report", status: "filed-verified", date: "2026-07-20",
          gist: "SPP's informational filing on regional resource adequacy in compliance with the show-cause order.",
          src: ["elibrary0803"], accession: "20260720-5205", reader: "report-el26-68-spp", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-69-000", step: "report", status: "filed-verified", date: "2026-07-20",
          gist: "NYISO's informational filing on regional resource adequacy in compliance with the show-cause order.",
          src: ["elibrary0803"], accession: "20260720-5217", reader: "report-el26-69-nyiso", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-70-000", step: "report", status: "filed-verified", date: "2026-07-20",
          gist: "MISO's informational filing on regional resource adequacy in compliance with the show-cause order.",
          src: ["elibrary0803"], accession: "20260720-5204", reader: "report-el26-70-miso", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-71-000", step: "report", status: "filed-verified", date: "2026-07-20",
          gist: "CAISO's informational filing on regional resource adequacy in compliance with the show-cause order.",
          src: ["elibrary0803"], accession: "20260720-5202", reader: "report-el26-71-caiso", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-72-000", step: "report", status: "filed-verified", date: "2026-07-20",
          gist: "Informational filing on regional resource adequacy. Outlines requiring new large loads to bring incremental new generation, and not procuring capacity for them through the regional capacity market.",
          src: ["isonews0721", "elibrary0803"], accession: "20260720-5216", reader: "report-el26-72-isone", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-67-000", step: "abeyance", status: "filed-verified", date: "2026-07-28",
          gist: "PJM Interconnection moves to hold the proceeding in abeyance with a shortened answer period; the Indicated PJM Transmission Owners file a parallel motion the same day. Filed five days ahead of the deadline. FERC sets an answer period Jul 30 (20260730-3026); Constellation and the PJM Industrial Customer Coalition answer in support Aug 3. Granted Aug 14 (letter order 20260814-3059, 196 FERC ¶ 61,129), together with the Indicated PJM TOs' and Silver Run Electric's motions; responses reset to Nov 16, 2026.",
          src: ["elibrary0803"], accession: "20260728-5084", reader: "motion-el26-67-pjm-abeyance", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-68-000", step: "abeyance", status: "filed-verified", date: "2026-08-03",
          gist: "Joint motion of Southwest Power Pool and other respondents to hold the proceeding in abeyance. Granted Aug 14 (letter order 20260814-3060, 196 FERC ¶ 61,128) for the 95 days the movants asked for rather than 90; responses reset to Nov 20, 2026, the latest of the six.",
          src: ["elibrary0803"], accession: "20260803-5209", reader: "motion-el26-68-spp-abeyance", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-69-000", step: "abeyance", status: "filed-verified", date: "2026-08-03",
          gist: "NYISO moves for abeyance; the New York Transmission Owners (Con Edison, NYSEG, National Grid, O&R, RG&E, Central Hudson) and LS Power Grid New York / New York Transco file two further, separate abeyance motions the same day. All three motions granted Aug 14 (letter order 20260814-3068, 196 FERC ¶ 61,130); responses reset to Nov 16, 2026.",
          src: ["elibrary0803"], accession: "20260803-5229", reader: "motion-el26-69-nyiso-abeyance", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-70-000", step: "abeyance", status: "filed-verified", date: "2026-08-03",
          gist: "Joint motion of MISO and the MISO Transmission Owners to hold the proceeding in abeyance. Granted Aug 14 (letter order 20260814-3058, 196 FERC ¶ 61,133) over American Municipal Power's opposition, without AMP's proposed 20-day condition but with an express reminder that any preliminary finding the §205 filings leave unaddressed returns to the show cause proceeding; responses reset to Nov 16, 2026.",
          src: ["elibrary0803"], accession: "20260803-5249", reader: "motion-el26-70-miso-abeyance", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-71-000", step: "abeyance", status: "filed-verified", date: "2026-08-03",
          gist: "CAISO moves for abeyance; a coalition of California transmission owners (SCE, SDG&E, PG&E and others) files a separate joint abeyance request the same day. The “Six Cities” (Anaheim, Azusa, Banning, Colton, Pasadena, Riverside) file a conditional abeyance motion, having already moved Jul 31 to rescind the order outright; the Western Area Power Administration separately moves to rescind as applied to itself. Granted Aug 14 by full order (20260814-3061, 196 FERC ¶ 61,131), which also granted the Six Cities' and WAPA's motions to rescind the order as against them under FPA §201(f) and amended the caption; responses reset to Nov 16, 2026.",
          src: ["elibrary0803"], accession: "20260803-5206", reader: "motion-el26-71-caiso-abeyance", verified_at: "2026-08-03",
        },
        {
          docket: "EL26-72-000", step: "abeyance", status: "filed-verified", date: "2026-08-03",
          gist: "Joint motion of ISO New England and the Participating Transmission Owners Administrative Committee to hold the proceeding in abeyance, following through on the intent signaled Jun 29. Granted Aug 14 (letter order 20260814-3056, 196 FERC ¶ 61,132); responses reset to Nov 16, 2026.",
          src: ["isonews0629", "elibrary0803"], accession: "20260803-5083", reader: "motion-el26-72-isone-abeyance", verified_at: "2026-08-03",
        },
      ],
    },

    // Comment dates on the section 205 filings made in answer to the show cause orders. One row per docket,
    // or one row for a set of small dockets that share a date (`dockets`). `noticed` is the date in FERC's
    // own notice. `moved` is a FERC action that changed it ("granted" on a motion, or "errata"). `asks` are
    // requests to change it; an ask with no `outcome` has not been ruled on. The operative date is DERIVED
    // (moved.to, else noticed.date), never written, so a ruling is one edit: add `moved`, set the outcome.
    commentDates: {
      asOf: "2027-01-01",
      note: "Each filing made in answer to the show cause orders has its own comment date, set by a FERC notice. A request to move a date changes nothing until FERC rules on it. All times are 5 p.m. Eastern.",
      rows: [
        { rto: "ISO-NE", filer: "ISO-NE, NEPOOL and the transmission owners", docket: "ER27-484", what: "Large-load tariff revisions",
          doc: "isone-large-load/filing-er27-484-isone-large-loads", noticed: { date: "2026-12-04", src: "cnf1113" },
          asks: [
            { by: "ISO-NE", to: "2026-12-07", filed: "2026-11-13", outcome: "not adopted: the notice set Dec 4", note: "Asked in the filing itself for a 24-day period. The notice set 21 days.", src: "isone1113" },
            { by: "Public Interest Organizations", who: "Conservation Law Foundation, Earthjustice and Environmental Defense Fund", to: "2027-01-14", filed: "2026-11-24", rulingBy: "2026-11-30", outcome: "denied", ruling: { date: "2026-12-01", src: "isoneden1201", doc: "isone-large-load/rec-20261201-3099" }, src: "pioext1124", doc: "isone-large-load/rec-20261124-5062" },
          ] },
        { rto: "PJM", filer: "PJM", docket: "ER27-531", what: "Fast Energization Process, three transmission services and co-location compliance",
          doc: "pjm-large-load/filing-er27-531-pjm-large-loads", noticed: { date: "2027-01-15", src: "cnf1118", note: "The 60 days PJM asked for." } },
        { rto: "PJM", filer: "PJM", docket: "ER27-522", what: "Ride-through and operating requirements for large computational loads",
          doc: "pjm-large-load/filing-er27-522-pjm-ride-through", noticed: { date: "2026-12-07", src: "cnf1118" } },
        { rto: "PJM", filer: "PJM Transmission Owners", docket: "ER27-520", what: "Tariff revisions for service to co-located and large loads",
          doc: "pjm-tos-large-load/filing-er27-520-pjm-tos-large-loads", noticed: { date: "2026-12-07", src: "cnf1116" },
          moved: { date: "2026-11-18", to: "2027-01-15", how: "errata", src: "errata1118", doc: "pjm-tos-large-load/rec-20261118-3051" } },
        { rto: "MISO", filer: "MISO and its transmission owners", docket: "ER27-526", what: "Large Load Project Review, cost recovery agreements and two new services",
          doc: "miso-large-load/filing-er27-526-miso-large-loads", noticed: { date: "2026-12-16", src: "cnf1118" },
          asks: [
            { by: "Community Organizations and Clean Energy Advocates", who: "Sierra Club, Natural Resources Defense Council, Fresh Energy, Clean Grid Alliance and four others", to: "2027-01-15", filed: "2026-11-18", rulingBy: "2026-11-23", src: "cocext1118", doc: "miso-large-load/rec-20261118-5011" },
          ] },
        { rto: "MISO", filer: "MISO", docket: "ER27-527", what: "GRITS, a firm and non-firm contract demand service",
          doc: "miso-large-load/filing-er27-527-miso-grits", noticed: { date: "2026-12-07", src: "cnf1118" },
          moved: { date: "2026-12-01", to: "2027-01-15", how: "granted", src: "misoext1201", doc: "miso-large-load/rec-20261201-3081" },
          asks: [
            { by: "MISO", to: "2027-01-15", filed: "2026-11-24", outcome: "granted", src: "misoext1124", doc: "miso-large-load/rec-20261124-5163",
              backed: [{ by: "Electric Power Supply Association", note: "Asks FERC to act by Nov 30.", src: "epsa1124", doc: "miso-large-load/rec-20261124-5245" }] },
          ] },
        { rto: "SPP", filer: "SPP", docket: "ER27-559", what: "High Impact Large Load transmission service and operating rules",
          doc: "spp-large-load/rec-20261118-5252", noticed: { date: "2026-12-09", src: "cnf1119" },
          moved: { date: "2026-12-01", to: "2027-01-05", how: "set", src: "sppext1201", doc: "spp-large-load/rec-20261201-3092" },
          asks: [
            { by: "Clean Energy Advocates", who: "Natural Resources Defense Council, Sustainable FERC Project, Advanced Power Alliance, Earthjustice and Sierra Club", to: "2027-01-15", filed: "2026-11-24", rulingBy: "2026-12-04", outcome: "FERC set Jan 5", src: "ceaext1124", doc: "spp-large-load/rec-20261124-5243", note: "The motion gives the noticed date as Dec 10; the notice says Dec 9." },
            { by: "Data Center Coalition", to: "2026-12-21", filed: "2026-11-25", rulingBy: "2026-12-01", outcome: "FERC set Jan 5", src: "dccext1125", doc: "spp-large-load/rec-20261125-5153" },
          ] },
        { rto: "SPP", filer: "SPP", docket: "ER27-577", what: "Load Safe Harbor Limit on upgrade costs",
          doc: "spp-large-load/rec-20261119-5227", noticed: { date: "2026-12-10", src: "cnf1119" },
          moved: { date: "2026-12-01", to: "2027-01-05", how: "set", src: "sppext577", doc: "spp-large-load/rec-20261201-3093" },
          asks: [
            { by: "Clean Energy Advocates", who: "Natural Resources Defense Council, Sustainable FERC Project, Advanced Power Alliance, Earthjustice and Sierra Club", to: "2027-01-15", filed: "2026-11-24", rulingBy: "2026-12-04", outcome: "FERC set Jan 5", src: "ceaext1124", doc: "spp-large-load/rec-20261124-5216" },
            { by: "Data Center Coalition", to: "2026-12-21", filed: "2026-11-25", rulingBy: "2026-12-01", outcome: "FERC set Jan 5", src: "dccext1125", doc: "spp-large-load/rec-20261125-5153" },
          ] },
        { rto: "SPP", filer: "SPP", docket: "ER27-578", what: "Price Adaptive Load Service",
          doc: "spp-large-load/rec-20261119-5243", noticed: { date: "2026-12-10", src: "cnf1120" },
          moved: { date: "2026-12-01", to: "2027-01-05", how: "set", src: "sppext578", doc: "spp-large-load/rec-20261201-3095" },
          asks: [
            { by: "Clean Energy Advocates", who: "Natural Resources Defense Council, Sustainable FERC Project, Advanced Power Alliance, Earthjustice and Sierra Club", to: "2027-01-15", filed: "2026-11-24", rulingBy: "2026-12-04", outcome: "FERC set Jan 5", src: "ceaext1124", doc: "spp-large-load/rec-20261124-5231",
              backed: [{ by: "Antora Energy", note: "It backs Jan 15, or Dec 17 at the least.", src: "antora1125", doc: "spp-large-load/rec-20261125-5179" }] },
            { by: "Data Center Coalition", to: "2026-12-21", filed: "2026-11-25", rulingBy: "2026-12-01", outcome: "FERC set Jan 5", src: "dccext1125", doc: "spp-large-load/rec-20261125-5153" },
          ] },
        { rto: "SPP", filer: "SPP", docket: "EL26-68", what: "Answers to SPP’s Nov 20 response to the show cause order",
          noticed: { date: "2026-12-21", src: "abeyance0814", note: "Set by the Aug 14 abeyance order. SPP’s response is on the public sheet (accession 20261120-5436)." },
          asks: [
            { by: "Clean Energy Advocates", who: "Natural Resources Defense Council, Sustainable FERC Project, Advanced Power Alliance, Earthjustice and Sierra Club", to: "2027-01-15", filed: "2026-11-24", rulingBy: "2026-12-04", src: "ceaext1124", doc: "sc-spp/rec-20261124-5265" },
          ] },
        { rto: "CAISO", filer: "CAISO", docket: "ER27-506", what: "Large-load amendment, first filing (CAISO moved to withdraw it on Nov 18)",
          doc: "caiso-large-load/filing-er27-506-caiso-large-loads", noticed: { date: "2026-12-07", src: "cnf1116", note: "Refiled the same day as ER27-532 with the same tariff records. CAISO moved on Nov 18 to withdraw this filing and close the docket; nothing from FERC was on the sheet on Dec 3. A Nov 18 amendment (ER27-506-001), noticed for Dec 9, only changes the filing code so the withdrawal can go through." } },
        { rto: "CAISO", filer: "CAISO", docket: "ER27-532", what: "Large-load amendment, refiled: a 50 MW definition and Flexible Interim Load Interconnection",
          doc: "caiso-large-load/rec-20261116-5343", noticed: { date: "2026-12-16", src: "cnf1118" } },
        { rto: "CAISO", filer: "Southern California Edison", docket: "ER27-508", what: "Transmission owner tariff revisions",
          doc: "caiso-large-load/rec-20261116-5210", noticed: { date: "2026-12-07", src: "cnf1116" },
          moved: { date: "2026-11-25", to: "2026-12-16", how: "granted", src: "ext1125", doc: "caiso-large-load/rec-20261125-3002" }, asks: [{ by: "Constellation", to: "2026-12-16", filed: "2026-11-19", rulingBy: "2026-11-23", outcome: "granted", src: "ceg1119", doc: "caiso-large-load/rec-20261119-5279" }] },
        { rto: "CAISO", filer: "Pacific Gas and Electric", docket: "ER27-513", what: "Transmission owner tariff revisions",
          doc: "caiso-large-load/rec-20261116-5257", noticed: { date: "2026-12-07", src: "cnf1116" },
          moved: { date: "2026-11-25", to: "2026-12-16", how: "granted", src: "ext1125", doc: "caiso-large-load/rec-20261125-3002" }, asks: [{ by: "Constellation", to: "2026-12-16", filed: "2026-11-19", rulingBy: "2026-11-23", outcome: "granted", src: "ceg1119", doc: "caiso-large-load/rec-20261119-5279" }] },
        { rto: "CAISO", filer: "San Diego Gas & Electric", docket: "ER27-521", what: "Transmission owner tariff revisions",
          doc: "caiso-large-load/rec-20261116-5311", noticed: { date: "2026-12-07", src: "cnf1118" },
          moved: { date: "2026-11-25", to: "2026-12-16", how: "granted", src: "ext1125", doc: "caiso-large-load/rec-20261125-3002" }, asks: [{ by: "Constellation", to: "2026-12-16", filed: "2026-11-19", rulingBy: "2026-11-23", outcome: "granted", src: "ceg1119", doc: "caiso-large-load/rec-20261119-5279" }] },
        { rto: "CAISO", filer: "Six smaller California transmission owners", what: "Transmission owner tariff revisions",
          dockets: [
            { docket: "ER27-499", filer: "Citizens Sunrise Transmission", src: "cnf1116" }, { docket: "ER27-500", filer: "Citizens Sycamore-Penasquitos Transmission", src: "cnf1116" },
            { docket: "ER27-501", filer: "Citizens S-Line Transmission", src: "cnf1116" }, { docket: "ER27-515", filer: "SunZia Transmission", src: "cnf1116" },
            { docket: "ER27-528", filer: "LS Power Grid California", src: "cnf1118" }, { docket: "ER27-534", filer: "DesertLink", src: "cnf1118" },
          ],
          noticed: { date: "2026-12-07", src: "cnf1116" },
          asks: [
            { by: "SCE, PG&E and SDG&E", to: "2026-12-16", filed: "2026-12-01", rulingBy: "2026-12-03", outcome: "denied", ruling: { date: "2026-12-04", src: "den1204", doc: "caiso-large-load/rec-20261204-3066" }, src: "scemot1201", doc: "caiso-large-load/rec-20261201-5278" },
          ] },
        { rto: "CAISO", filer: "DCR Transmission and Viridon Path 15", what: "Transmission owner tariff revisions",
          dockets: [
            { docket: "ER27-512", filer: "DCR Transmission", src: "cnf1116" }, { docket: "ER27-523", filer: "Viridon Path 15", src: "cnf1118" },
          ],
          noticed: { date: "2026-12-07", src: "cnf1116" },
          moved: { date: "2026-12-04", to: "2026-12-16", how: "granted", src: "ext1204", doc: "caiso-large-load/rec-20261204-3068" },
          asks: [
            { by: "SCE, PG&E and SDG&E", to: "2026-12-16", filed: "2026-12-01", rulingBy: "2026-12-03", outcome: "granted", ruling: { date: "2026-12-04", src: "ext1204", doc: "caiso-large-load/rec-20261204-3068" }, src: "scemot1201", doc: "caiso-large-load/rec-20261201-5278" },
          ] },
        { rto: "CAISO", filer: "Three smaller California transmission owners", what: "Transmission owner tariff revisions",
          dockets: [
            { docket: "ER27-530", filer: "Horizon West Transmission", src: "cnf1118" }, { docket: "ER27-533", filer: "GridLiance West", src: "cnf1118" },
            { docket: "ER27-535", filer: "Trans Bay Cable", src: "cnf1118" },
          ],
          noticed: { date: "2026-12-16", src: "cnf1118" } },
        { rto: "NYISO", filer: "NYISO", docket: "ER27-517", what: "Large Load Integration Procedures and two withdrawal services",
          doc: "nyiso-large-load/filing-er27-517-nyiso-large-loads", noticed: { date: "2026-12-07", src: "cnf1116" },
          moved: { date: "2026-11-18", to: "2026-12-14", how: "errata", src: "errata1118", doc: "nyiso-large-load/rec-20261118-3050" } },
        { rto: "NYISO", filer: "New York Transmission Owners", docket: "ER27-529", what: "Tariff revisions for integrating large loads",
          doc: "nyiso-large-load/rec-20261116-5335", noticed: { date: "2026-12-07", src: "cnf1118" },
          moved: { date: "2026-12-07", to: "2026-12-14", how: "set", src: "ext529", doc: "nyiso-large-load/rec-20261207-3045" },
          asks: [
            { by: "NYISO", to: "2026-12-18", filed: "2026-12-02", rulingBy: "2026-12-07", outcome: "FERC set Dec 14", src: "nyisoext1202", doc: "nyiso-large-load/rec-20261202-5209", note: "NYISO says the New York Transmission Owners do not oppose." },
          ] },
        { rto: "NYISO", filer: "LS Power Grid New York", docket: "ER27-518", what: "Cost recovery for upgrades driven by large loads",
          doc: "nyiso-large-load/rec-20261116-5286", noticed: { date: "2026-12-07", src: "cnf1116" } },
      ],
    },
  };

  // ---- Record-to-rule crosswalk (policy-analysis-spec.md Part 3.3) ----------------------------
  // One row per canonical comment-period issue (the aq: ANOPR questions + the pr: reform principles).
  // Joins four surfaces the site already holds: what DOE's ANOPR proposed (`anopr`, a curator paraphrase
  // of categories[].doe / the ANOPR principle text), what the June 18 orders DID with it (`status` + a
  // verbatim, page-cited order quote in `did`), and where it goes NEXT (`next`, joined live to the §206
  // procedural clock and the Section IV briefing questions by id).
  //
  //   status  — directed : the orders direct a tariff change on it
  //             briefed  : the live question is posed in Section IV (asked, not decided)
  //             resolved : fixed in the E-2 co-location order
  //             silent   : the orders do not direct anything on it; it stays open in RM26-4
  //   did     — { q, order, pg } verbatim in sources/text/orders/<order>.txt (guarded by
  //             tests/policy-map.test.mjs, the same sweep behind the directive quotes). Absent on `silent`.
  //   next    — { vehicle, step?, briefingId? }; `step` is a procedural.steps id, `briefingId` a
  //             briefing.questions id. `vehicle` ∈ compliance-filing | e2-paper-hearing | rm26-4-rule.
  //   note    — curator judgment lane (labeled as such in the UI). `anopr` and `note` are curator prose,
  //             not quotes; every `did.q` is verbatim. The rg: (region) lens gets no rows: regions are
  //             venues, not policies. An issue with no row renders "not yet mapped," never a guessed status.
  const policyMap = [
    { issue: "aq:jurisdiction",
      anopr: "Limit the reforms to interconnections made directly to transmission (the seven-factor test), so state authority over generation siting and retail rates is left untouched.",
      status: "silent",
      next: { vehicle: "rm26-4-rule" },
      note: "The orders deliberately stop short of the ANOPR's broadest jurisdictional theory. They guard against cost-shifting among transmission customers and leave retail cost-shifting to the states, so the transmission-only limit is honored by restraint rather than written into any tariff.",
      sources: ["fercFS", "doe403"] },
    { issue: "aq:threshold",
      anopr: "Apply the reforms to new loads above 20 MW; DOE asked whether that line is right, or needed at all.",
      status: "silent",
      next: { vehicle: "rm26-4-rule" },
      note: "The orders set no uniform threshold. Each RTO defines large load its own way (SPP adopts its HILL definition; NYISO is directed to create one), so the 20 MW line DOE floated stays an open question in the rulemaking.",
      sources: ["fercFS"] },
    { issue: "aq:jointstudy",
      anopr: "Study large loads and hybrid facilities together with their generation, to site them efficiently and cut network upgrades.",
      status: "directed",
      did: { q: "address the rates, terms, and conditions of service that apply to co-location arrangements", order: "E-9", pg: 21 },
      next: { vehicle: "compliance-filing", step: "showcause" },
      note: "Five orders direct each RTO to set co-location terms in its filing; the joint load-and-generation study DOE proposed is left to each RTO to design. PJM's is finalized in E-2." },
    { issue: "aq:deposits",
      anopr: "Standardize study deposits, readiness requirements, and withdrawal penalties to deter speculative requests.",
      status: "directed",
      did: { q: "it lacks a definition of large load, as a new category of load", order: "E-12", pg: 41 },
      next: { vehicle: "compliance-filing", step: "showcause" },
      note: "Readiness and anti-speculation requirements ride on the study-process reform. NYISO is directed to define large load as a category with readiness requirements; the others fold deposits and penalties into their study procedures." },
    { issue: "aq:hybridrights",
      anopr: "Study hybrid load-plus-generation facilities by the injection and withdrawal rights they request.",
      status: "directed",
      did: { q: "transmission services that reflect Eligible Customers taking transmission service on behalf of co-located loads, load with behind the meter generation, and flexible large loads", order: "E-8", pg: 7 },
      next: { vehicle: "compliance-filing", step: "showcause" },
      note: "The orders direct co-location and behind-the-meter services but do not prescribe DOE's injection and withdrawal-rights study; each RTO proposes how hybrids are studied and metered in its filing." },
    { issue: "aq:protection",
      anopr: "Require hybrids to install system-protection facilities that block injections or withdrawals beyond their granted rights.",
      status: "silent",
      next: { vehicle: "rm26-4-rule" },
      note: "No order directs the system-protection equipment DOE proposed to enforce injection and withdrawal limits. It is the most granular co-location mechanic and stays with each RTO's design and the open rulemaking.",
      sources: ["doe403"] },
    { issue: "aq:expedited",
      anopr: "Fast-track the study of loads and hybrids that agree to be curtailable and dispatchable; DOE asked whether such studies could finish in 60 days.",
      status: "directed",
      did: { q: "transmission services that reflect Eligible Customers taking transmission service on behalf of flexible large loads that are willing and able to limit their use of the transmission system", order: "E-7", pg: 56 },
      next: { vehicle: "compliance-filing", step: "showcause" },
      note: "The orders direct new services that reward curtailable load, the speed-to-power lever. DOE's 60-day study target stays an open question the filings may answer." },
    { issue: "aq:upgradecost",
      anopr: "Make large loads pay 100% of the network upgrades they trigger; DOE left crediting those payments over a term an open question.",
      status: "directed",
      did: { q: "establish a mechanism to ensure such payments are appropriately credited toward transmission owners’ transmission revenue requirements", order: "E-9", pg: 21 },
      next: { vehicle: "compliance-filing", step: "showcause", briefingId: "costshift" },
      note: "Cost responsibility runs through the pro forma cost-recovery agreement. SPP is directed to build the crediting mechanism DOE flagged; for the others crediting stays an open design question." },
    { issue: "pr:study",
      anopr: "Build an efficient, non-discriminatory application and study process, and evaluate alternative transmission technologies before defaulting to conventional network upgrades.",
      status: "directed",
      did: { q: "the application process, study procedures, and ongoing operational requirements that apply to Eligible Customers seeking transmission service on behalf of large loads", order: "E-7", pg: 7 },
      next: { vehicle: "compliance-filing", step: "showcause", briefingId: "att" },
      note: "Every order directs a defined large-load study path. Whether the tariff must require evaluating alternative transmission technologies first is posed as a Section IV briefing question." },
    { issue: "pr:cost",
      anopr: "Prevent cost-shifting and require transparency into how network-upgrade costs are identified, allocated, and recovered.",
      status: "directed",
      did: { q: "a pro forma cost recovery agreement between PJM, the relevant transmission owner, and Eligible Customer … to mitigate the risk of cost shifting among transmission customers", order: "E-7", pg: 28 },
      next: { vehicle: "compliance-filing", step: "showcause", briefingId: "costshift" },
      note: "The orders direct a pro forma cost-recovery agreement and cost transparency. The design of cost-shift protections, including a minimum level of cost recovery and financial security, is posed as a Section IV briefing question." },
    { issue: "pr:colo",
      anopr: "Accommodate co-location and behind-the-meter generation with clear terms for loads sited at or near their own generation.",
      status: "resolved",
      did: { q: "we establish as just and reasonable certain rates, terms, and conditions for the new transmission services directed in the December Order", order: "E-2", pg: 5 },
      next: { vehicle: "e2-paper-hearing", step: "showcause" },
      note: "PJM's co-location framework is finalized in E-2, which sets the rates for Interim NITS and Firm and Non-Firm Contract Demand. The other five orders direct each RTO to address co-location in its own filing." },
    { issue: "pr:flex",
      anopr: "Provide new transmission services for flexible large loads that are willing to curtail, and study whether their interconnection can be expedited.",
      status: "directed",
      did: { q: "transmission services that reflect Eligible Customers taking transmission service on behalf of flexible large loads that are willing and able to limit their use of the transmission system", order: "E-7", pg: 56 },
      next: { vehicle: "compliance-filing", step: "showcause", briefingId: "planning" },
      note: "The orders direct services that reward flexibility. Their effect on regional and local transmission planning is posed as a Section IV briefing question." },
    { issue: "pr:proximate",
      anopr: "Create a process to study generation serving electrically proximate or co-located loads, with an SSR/RMR-type reliability review.",
      status: "briefed",
      did: { q: "the rates, terms, and conditions of service applicable to interconnection customers serving electrically proximate large load or co-located load", order: "E-11", pg: 7 },
      next: { vehicle: "compliance-filing", step: "showcause", briefingId: "proximate" },
      note: "The orders direct a study process for proximate generation. Whether such a generator can join the RTO's energy, ancillary, and capacity markets, and how it is accredited, is posed as a Section IV briefing question." },
  ];

  return { SOURCES, meta, kpis, tracks, timeline, toplines, categories, dockets, colocation, jurisdiction, regional, comments, commissioners, briefing, participate, procedural, policyMap };
})();
