// Grievance intent taxonomy + UP jurisdiction priors.
//
// Each intent carries:
//  - patterns: Hinglish / Hindi (Devanagari) / English regexes, matched per clause
//  - dist:     prior probability over departments (the "UP Jurisdiction Rule Graph" edge weights)
//  - resolve:  optional context-aware prior (e.g. rural vs urban, govt vs private land)
//  - absorbs:  intents that are *consequences* of this one and should not cause a split
//  - basePriority / hazard / utility: inputs to P0–P3 urgency scoring

const W = '[^,.|।]' // "within the same clause" character class

const shift = (dist, to, amount) => {
  const out = { ...dist }
  const from = Object.keys(out).filter((k) => k !== to)
  const total = from.reduce((s, k) => s + out[k], 0) || 1
  const moved = Math.min(amount, total)
  from.forEach((k) => { out[k] -= (out[k] / total) * moved })
  out[to] = (out[to] || 0) + moved
  return out
}

export const INTENTS = [
  {
    id: 'water_main_burst', label: 'Water main pipeline burst', labelHi: 'मुख्य पाइपलाइन फटी',
    category: 'Water supply infrastructure', dist: { JAL_NIGAM: 0.93, NAGAR_NIGAM: 0.07 },
    basePriority: 'P1', utility: true,
    absorbs: ['waterlogging', 'water_leak', 'no_water_supply'],
    patterns: [
      new RegExp(`(pipe\\s*line|pipeline|pipe|paip|main\\s*line)${W}{0,30}(phat|fat|burst|phoot|foot gayi)`, 'i'),
      new RegExp(`(phat|burst)${W}{0,12}(pipe|pipeline)`, 'i'),
      /water\s*main/i,
      new RegExp(`(पाइप|पाइपलाइन)${W}{0,25}(फट|फूट)`, 'i'),
    ],
  },
  {
    id: 'water_leak', label: 'Water pipeline leakage', labelHi: 'पाइप लीकेज',
    category: 'Water supply infrastructure', dist: { JAL_NIGAM: 0.86, NAGAR_NIGAM: 0.08, PWD: 0.06 },
    basePriority: 'P2', utility: true, absorbs: ['waterlogging'],
    patterns: [
      new RegExp(`(pipe|pipeline|nal|tap|tanki|paip)${W}{0,30}(leak|reesa|ris raha|ris rahi|tapak|risaav)`, 'i'),
      /\bleak(age|ing)?\b/i,
      new RegExp(`(पाइप|नल)${W}{0,20}(लीक|रिस)`, 'i'),
    ],
  },
  {
    id: 'no_water_supply', label: 'Water supply disruption', labelHi: 'पानी की आपूर्ति बाधित',
    category: 'Water supply', dist: { JAL_NIGAM: 0.9, NAGAR_NIGAM: 0.1 },
    basePriority: 'P2', utility: true,
    patterns: [
      new RegExp(`(paani|pani|water)${W}{0,25}(nahi|nahin|nhi|na)\\s*(aa|aata|aati|mil|aaya)`, 'i'),
      /no\s+water/i,
      new RegExp(`water\\s+supply${W}{0,20}(stop|band|disrupt|not|off)`, 'i'),
      new RegExp(`(paani|pani)${W}{0,12}supply${W}{0,10}(band|bandh)`, 'i'),
      new RegExp(`पानी${W}{0,20}(नहीं|बंद)`, 'i'),
      new RegExp(`सप्लाई${W}{0,10}बंद`, 'i'),
    ],
  },
  {
    id: 'dirty_water', label: 'Contaminated drinking water', labelHi: 'गंदा पानी',
    category: 'Water quality', dist: { JAL_NIGAM: 0.82, HEALTH: 0.18 },
    basePriority: 'P1', utility: true,
    patterns: [
      /(ganda|gandaa|gandi|dirty|contaminated|peela|badbudar)\s*(paani|pani|water)/i,
      new RegExp(`(paani|pani|water)${W}{0,15}(ganda|gandaa|dirty|contaminated|badbu|peela)`, 'i'),
      /गंदा\s*पानी/i,
    ],
  },
  {
    id: 'waterlogging', label: 'Waterlogging on road', labelHi: 'जलभराव',
    category: 'Urban drainage', dist: { NAGAR_NIGAM: 0.8, PWD: 0.2 },
    basePriority: 'P2',
    patterns: [
      new RegExp(`(paani|pani|water)${W}{0,15}(bhara|bhar gaya|bhar gayi|jama|jam gaya|beh raha|bhar aaya)`, 'i'),
      /jal\s*bhara?a?v/i, /water\s*logg/i, /flood(ed|ing)?\b/i, /(जलभराव|पानी\s*भर)/i,
    ],
  },
  {
    id: 'drain_block', label: 'Blocked drain / sewer overflow', labelHi: 'नाला जाम',
    category: 'Sanitation & drainage', dist: { NAGAR_NIGAM: 0.85, JAL_NIGAM: 0.15 },
    basePriority: 'P2',
    patterns: [
      new RegExp(`(nala|naala|naali|nali|drain|sewer|seewar|sewage|gutter)${W}{0,25}(jam|block|chok|overflow|ubal|bhar)`, 'i'),
      new RegExp(`(overflow|choke)${W}{0,10}(nala|drain|sewer|naali)`, 'i'),
      new RegExp(`(नाला|नाली|सीवर)${W}{0,20}(जाम|चोक|बह)`, 'i'),
    ],
  },
  {
    id: 'open_manhole', label: 'Open manhole (public safety)', labelHi: 'खुला मैनहोल',
    category: 'Sanitation & public safety', dist: { NAGAR_NIGAM: 0.9, JAL_NIGAM: 0.1 },
    basePriority: 'P1', hazard: true, absorbs: ['drain_block'],
    patterns: [
      new RegExp(`(manhole|man hole|chamber|gutter)${W}{0,25}(khula|khuli|open|dhakkan|cover|toota)`, 'i'),
      new RegExp(`(khula|open)${W}{0,10}(manhole|gutter|chamber)`, 'i'),
      /मैनहोल/i,
    ],
  },
  {
    id: 'garbage', label: 'Garbage / sanitation lapse', labelHi: 'कूड़ा व गंदगी',
    category: 'Solid waste management', dist: { NAGAR_NIGAM: 0.95, HEALTH: 0.05 },
    basePriority: 'P3',
    patterns: [/(kooda|kuda|koodaa|kachra|kachara|kachda|garbage|trash|gandagi|safai nahi)/i, /(कूड़ा|कचरा|गंदगी)/i],
  },
  {
    id: 'streetlight', label: 'Streetlight not working', labelHi: 'स्ट्रीट लाइट खराब',
    category: 'Street lighting', dist: { NAGAR_NIGAM: 0.85, UPPCL: 0.15 },
    basePriority: 'P3', absorbs: ['power_cut'],
    patterns: [/(street\s*light|streetlight|light\s*pole|khambe?\s*ki\s*light|road\s*light)/i, /स्ट्रीट\s*लाइट/i],
  },
  {
    id: 'stray_animals', label: 'Stray animal menace', labelHi: 'आवारा पशु',
    category: 'Animal control', dist: { NAGAR_NIGAM: 0.9, HEALTH: 0.1 },
    basePriority: 'P2',
    patterns: [new RegExp(`(aawara|awara|stray)${W}{0,10}(kutt|dog|pashu|saand|cattle|gaay|janwar|animal)`, 'i'), /आवारा/i],
  },
  {
    id: 'tree_fall', label: 'Fallen tree / branch', labelHi: 'पेड़ गिरा',
    category: 'Public safety', dist: { NAGAR_NIGAM: 0.8, PWD: 0.2 },
    basePriority: 'P1', hazard: true,
    patterns: [new RegExp(`(ped|tree|daal|branch)${W}{0,15}(gir|fall|fallen)`, 'i')],
  },
  {
    id: 'road_damage', label: 'Road damage / potholes', labelHi: 'सड़क क्षतिग्रस्त',
    category: 'Roads & infrastructure', dist: { PWD: 0.82, NAGAR_NIGAM: 0.18 },
    basePriority: 'P2',
    patterns: [
      new RegExp(`(road|sadak|sarak|marg)${W}{0,25}(toot|tut|gaddh|gadd|pothole|damage|broken|kharab|ukhad|dhans|jarjar)`, 'i'),
      /(pothole|gaddh[ae]|गड्ढ)/i,
      new RegExp(`(tooti|tuti|toota|broken|damaged)${W}{0,8}(road|sadak|sarak)`, 'i'),
      new RegExp(`सड़क${W}{0,20}(टूट|खराब|धंस)`, 'i'),
    ],
  },
  {
    id: 'live_wire', label: 'Live / hanging electric wire', labelHi: 'लटकता बिजली का तार',
    category: 'Electrical safety', dist: { UPPCL: 0.95, NAGAR_NIGAM: 0.05 },
    basePriority: 'P1', hazard: true, utility: true,
    absorbs: ['power_cut', 'wire_damage', 'streetlight'],
    patterns: [
      /(live|nanga|naked|khula|bina cover)\s*(wire|taar|tar|cable)/i,
      new RegExp(`(wire|taar|cable)${W}{0,25}(latak|lataka|hanging|jhool|neeche aa|zameen par|gir gaya|gir gayi|gira)`, 'i'),
      new RegExp(`(current|karant|करंट|shock)${W}{0,15}(lag|maar|aa raha|daud)`, 'i'),
      /(sparking|chingari)/i,
      /(लटक|नंगा\s*तार)/i,
    ],
  },
  {
    id: 'wire_damage', label: 'Electric line damaged / cut', labelHi: 'बिजली का तार क्षतिग्रस्त',
    category: 'Electrical infrastructure', dist: { UPPCL: 0.8, POLICE: 0.2 },
    basePriority: 'P1', utility: true, absorbs: ['crime', 'power_cut'],
    patterns: [
      new RegExp(`(bijli|electric|light|power)\\s*(ka|ki|ke)?\\s*(taar|tar|wire|cable|khamba|pole)${W}{0,25}(tod|toot|tut|kaat|kat|chor|stolen|cut|damage|ukhad)`, 'i'),
      /(taar|wire|cable)\s*(chori|kaat)/i,
      new RegExp(`(khamba|pole)${W}{0,15}(toot|tut|jhuk|gir)`, 'i'),
    ],
  },
  {
    id: 'power_cut', label: 'Power outage', labelHi: 'बिजली कटौती',
    category: 'Power supply', dist: { UPPCL: 0.96, NAGAR_NIGAM: 0.04 },
    basePriority: 'P2', utility: true,
    patterns: [
      new RegExp(`(bijli|light|power|electricity)${W}{0,25}(nahi|nahin|nhi|gayab|gul|cut|kati|kat gayi|outage|not coming|gone)`, 'i'),
      /power\s*(cut|outage|failure)/i,
      /(load\s*shedding|katauti)/i,
      new RegExp(`बिजली${W}{0,20}(नहीं|गायब|कटौती)`, 'i'),
    ],
  },
  {
    id: 'transformer', label: 'Transformer failure', labelHi: 'ट्रांसफार्मर खराब',
    category: 'Power distribution', dist: { UPPCL: 0.97, NAGAR_NIGAM: 0.03 },
    basePriority: 'P1', utility: true, absorbs: ['power_cut', 'low_voltage'],
    patterns: [/(transformer|transformar|tranformer|ट्रांसफार्मर|ट्रांसफॉर्मर)/i],
  },
  {
    id: 'low_voltage', label: 'Low voltage / fluctuation', labelHi: 'कम वोल्टेज',
    category: 'Power supply', dist: { UPPCL: 0.97, NAGAR_NIGAM: 0.03 },
    basePriority: 'P2', utility: true,
    patterns: [/(low|kam|कम)\s*(voltage|वोल्टेज)/i, new RegExp(`voltage${W}{0,10}(kam|low|fluctuat|up down)`, 'i')],
  },
  {
    id: 'electricity_bill', label: 'Electricity billing / meter issue', labelHi: 'बिजली बिल / मीटर',
    category: 'Billing', dist: { UPPCL: 0.96, REVENUE: 0.04 },
    basePriority: 'P3',
    patterns: [/(bijli|electricity|light)\s*(ka|ki)?\s*bill/i, new RegExp(`meter${W}{0,15}(tez|fast|faulty|kharab|jump)`, 'i'), new RegExp(`(galat|wrong|zyada|excess)${W}{0,10}bill`, 'i')],
  },
  {
    id: 'encroachment', label: 'Land encroachment / obstruction', labelHi: 'अवैध कब्ज़ा / अतिक्रमण',
    category: 'Land & encroachment', basePriority: 'P2',
    dist: { REVENUE: 0.58, POLICE: 0.42 },
    // Revenue (Tehsil) owns land records; Police owns criminal trespass. The prior
    // shifts with context — this is exactly where the confidence gate earns its keep.
    resolve: (text) => {
      const govt = /(sarkari|govt|government|gram\s*sabha|nazul|सरकारी|ग्राम\s*सभा)/i.test(text)
      let d = govt ? { REVENUE: 0.7, POLICE: 0.3 } : { REVENUE: 0.58, POLICE: 0.42 }
      const notes = [govt ? 'Government land → Revenue (Tehsil) prior 70%' : 'Private/neighbour dispute → Revenue prior 58%']
      if (/(kar\s*rahe|kar\s*raha|kar\s*rahi|ongoing|abhi\s*bhi)/i.test(text)) { d = shift(d, 'POLICE', 0.06); notes.push('Ongoing activity ("kar rahe hain") → +6% UP Police') }
      if (/(maar|marpeet|dhamki|gundagardi|hathiyar|threat|goli)/i.test(text)) { d = shift(d, 'POLICE', 0.2); notes.push('Threat / violence cue → +20% UP Police') }
      return { dist: d, notes }
    },
    patterns: [
      /(kabza|kabja|qabza|kabjaa|encroach|atikraman|कब्जा|कब्ज़ा|अतिक्रमण)/i,
      new RegExp(`(raasta|rasta|chak road|gali)${W}{0,30}(band kar|rok)`, 'i'),
      new RegExp(`(deewar|diwar|wall)${W}{0,25}(bana|khadi|construct|utha)`, 'i'),
      new RegExp(`(padosi|neighbou?r)${W}{0,30}(zameen|jameen|raasta|rasta|deewar|kabza)`, 'i'),
    ],
  },
  {
    id: 'crime', label: 'Law & order / theft / threat', labelHi: 'कानून व्यवस्था',
    category: 'Law & order', dist: { POLICE: 0.95, REVENUE: 0.05 },
    basePriority: 'P1',
    patterns: [/(chori|theft|stolen|loot|chain\s*snatch|marpeet|maarpeet|maar\s*peet|jhagda|dhamki|harass|chhed|gundagardi|avaidh\s*sharab|चोरी|मारपीट|धमकी)/i],
  },
  {
    id: 'noise', label: 'Noise nuisance', labelHi: 'ध्वनि प्रदूषण',
    category: 'Public nuisance', dist: { POLICE: 0.75, NAGAR_NIGAM: 0.25 },
    basePriority: 'P3',
    patterns: [/(\bdj\b|loudspeaker|loud\s*speaker|shor\s*sharaba|noise\s*pollution|tez\s*awaaz)/i],
  },
  {
    id: 'dengue_mosquito', label: 'Mosquito breeding / vector-borne disease', labelHi: 'मच्छर / डेंगू',
    category: 'Public health', dist: { HEALTH: 0.78, NAGAR_NIGAM: 0.22 },
    basePriority: 'P2',
    patterns: [/(dengue|dengu|malaria|machhar|machchhar|machchar|mosquito|fogging|chikungunya|डेंगू|मच्छर|मलेरिया)/i],
  },
  {
    id: 'health_facility', label: 'PHC / hospital service lapse', labelHi: 'स्वास्थ्य केंद्र में लापरवाही',
    category: 'Public health services', dist: { HEALTH: 0.94, NAGAR_NIGAM: 0.06 },
    basePriority: 'P2',
    patterns: [
      new RegExp(`(doctor|daktar|\\bdr\\b|chikitsak)${W}{0,30}(nahi|nahin|absent|gayab|baithte|milte|late)`, 'i'),
      new RegExp(`(\\bphc\\b|\\bchc\\b|hospital|aspatal|asptal|dispensary|swasthya kendra|health cent)${W}{0,35}(nahi|band|absent|dawa|dawai|medicine|staff|laparwahi)`, 'i'),
      new RegExp(`(dawai|dawa|medicine|dawaiyan)${W}{0,15}(nahi|khatam|unavailable|out of stock)`, 'i'),
      /(अस्पताल|डॉक्टर)/i,
    ],
  },
  {
    id: 'ambulance', label: 'Ambulance not reaching', labelHi: 'एम्बुलेंस नहीं पहुँची',
    category: 'Emergency health', dist: { HEALTH: 0.95, POLICE: 0.05 },
    basePriority: 'P0', hazard: true,
    patterns: [new RegExp(`(ambulance|एम्बुलेंस|\\b108\\b|\\b102\\b)${W}{0,30}(nahi|late|der|not)`, 'i')],
  },
  {
    id: 'handpump', label: 'Hand pump / rural water point broken', labelHi: 'हैंडपंप खराब',
    category: 'Rural water supply', basePriority: 'P2', utility: true, absorbs: ['no_water_supply'],
    dist: { PANCHAYATI_RAJ: 0.62, JAL_NIGAM: 0.38 },
    resolve: (text, location) => {
      if (location?.type === 'urban') return { dist: { JAL_NIGAM: 0.72, NAGAR_NIGAM: 0.28 }, notes: ['Urban hand pump → Jal Sansthan prior 72%'] }
      return { dist: { PANCHAYATI_RAJ: 0.62, JAL_NIGAM: 0.38 }, notes: ['Rural hand pump: Gram Panchayat (62%) vs Jal Jeevan Mission / Jal Nigam (38%)'] }
    },
    patterns: [/(hand\s*pump|handpump|hendpump|hand-pump|india\s*mark|हैंडपंप|हैण्डपम्प)/i, new RegExp(`(tubewell|tube well)${W}{0,15}(kharab|toota|band|kaam nahi)`, 'i')],
  },
]

export const INTENT_BY_ID = Object.fromEntries(INTENTS.map((i) => [i.id, i]))

export const EXPLICIT_DEPTS = [
  { dept: 'JAL_NIGAM', re: /(jal\s*nigam|jal\s*sansthan|jal\s*kal|जल\s*निगम|जल\s*संस्थान)/i },
  { dept: 'UPPCL', re: /(uppcl|bijli\s*vibhag|vidyut\s*vibhag|\blesa\b|power\s*corporation|बिजली\s*विभाग|विद्युत)/i },
  { dept: 'NAGAR_NIGAM', re: /(nagar\s*nigam|municipal|nagar\s*palika|नगर\s*निगम)/i },
  { dept: 'PWD', re: /(\bpwd\b|lok\s*nirman|public\s*works|लोक\s*निर्माण)/i },
  { dept: 'POLICE', re: /(police|thana|daroga|पुलिस|थाना)/i },
  { dept: 'REVENUE', re: /(tehsil|lekhpal|tehsildar|revenue|\bsdm\b|तहसील|लेखपाल)/i },
  { dept: 'PANCHAYATI_RAJ', re: /(pradhan|gram\s*panchayat|panchayat|\bbdo\b|प्रधान|पंचायत)/i },
  { dept: 'HEALTH', re: /(\bcmo\b|swasthya\s*vibhag|health\s*department|स्वास्थ्य\s*विभाग)/i },
]

// Simulated on-device vision model labels for the photo upload.
export const VISION_TAGS = [
  { keys: ['pipe', 'water', 'leak', 'flood', 'paani'], label: 'Broken water pipeline / waterlogging', hint: 'pipeline phat gayi hai, paani bhara hai', intent: 'water_main_burst' },
  { keys: ['road', 'pothole', 'sadak', 'street'], label: 'Damaged road surface / potholes', hint: 'sadak toot gayi hai, gaddhe hain', intent: 'road_damage' },
  { keys: ['wire', 'pole', 'electric', 'bijli', 'transformer'], label: 'Hanging electric wire near pole', hint: 'bijli ka taar latak raha hai', intent: 'live_wire' },
  { keys: ['garbage', 'trash', 'waste', 'kooda', 'dump'], label: 'Garbage dump / overflowing bin', hint: 'kooda pada hai', intent: 'garbage' },
  { keys: ['drain', 'sewer', 'nala', 'gutter'], label: 'Clogged drain / sewage overflow', hint: 'nala jam hai, overflow ho raha hai', intent: 'drain_block' },
  { keys: ['light', 'lamp', 'dark'], label: 'Non-functional streetlight', hint: 'street light kharab hai', intent: 'streetlight' },
]
