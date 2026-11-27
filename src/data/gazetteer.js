// Lightweight Lucknow / UP gazetteer used by the local jurisdiction engine.
// Ward numbers are illustrative for the prototype; in production this table
// would be loaded from the Nagar Nigam ward GIS layer and the Revenue village master.

export const LOCALITIES = [
  { key: 'gomti_nagar', name: 'Gomti Nagar', aliases: ['gomti nagar', 'gomtinagar', 'गोमती नगर'], ward: 'Ward 72', zone: 'Zone 4', type: 'urban' },
  { key: 'alambagh', name: 'Alambagh', aliases: ['alambagh', 'alam bagh', 'आलमबाग'], ward: 'Ward 18', zone: 'Zone 5', type: 'urban' },
  { key: 'chinhat', name: 'Chinhat', aliases: ['chinhat', 'chinahat', 'चिनहट'], ward: 'Ward 89', zone: 'Zone 7', type: 'urban' },
  { key: 'indiranagar', name: 'Indiranagar', aliases: ['indiranagar', 'indira nagar', 'इंदिरा नगर', 'इंदिरानगर'], ward: 'Ward 61', zone: 'Zone 3', type: 'urban' },
  { key: 'hazratganj', name: 'Hazratganj', aliases: ['hazratganj', 'hazrat ganj', 'हज़रतगंज', 'हजरतगंज'], ward: 'Ward 33', zone: 'Zone 1', type: 'urban' },
  { key: 'aliganj', name: 'Aliganj', aliases: ['aliganj', 'अलीगंज'], ward: 'Ward 45', zone: 'Zone 6', type: 'urban' },
  { key: 'aminabad', name: 'Aminabad', aliases: ['aminabad', 'अमीनाबाद'], ward: 'Ward 29', zone: 'Zone 1', type: 'urban' },
  { key: 'charbagh', name: 'Charbagh', aliases: ['charbagh', 'चारबाग'], ward: 'Ward 21', zone: 'Zone 1', type: 'urban' },
  { key: 'jankipuram', name: 'Jankipuram', aliases: ['jankipuram', 'जानकीपुरम'], ward: 'Ward 52', zone: 'Zone 6', type: 'urban' },
  { key: 'mahanagar', name: 'Mahanagar', aliases: ['mahanagar', 'महानगर'], ward: 'Ward 40', zone: 'Zone 3', type: 'urban' },
  { key: 'rajajipuram', name: 'Rajajipuram', aliases: ['rajajipuram', 'राजाजीपुरम'], ward: 'Ward 12', zone: 'Zone 5', type: 'urban' },
  { key: 'vikas_nagar', name: 'Vikas Nagar', aliases: ['vikas nagar', 'विकास नगर'], ward: 'Ward 47', zone: 'Zone 6', type: 'urban' },
  { key: 'bkt', name: 'Bakshi Ka Talab', aliases: ['bakshi ka talab', 'bakshi-ka-talab', 'bakshi ka taalab', 'bkt', 'बख्शी का तालाब'], ward: 'Block BKT', zone: 'Rural · Tehsil BKT', type: 'rural' },
  { key: 'malihabad', name: 'Malihabad', aliases: ['malihabad', 'मलिहाबाद'], ward: 'Block Malihabad', zone: 'Rural · Tehsil Malihabad', type: 'rural' },
  { key: 'mohanlalganj', name: 'Mohanlalganj', aliases: ['mohanlalganj', 'मोहनलालगंज'], ward: 'Block Mohanlalganj', zone: 'Rural · Tehsil Mohanlalganj', type: 'rural' },
]

// Named sub-areas that also imply their parent locality.
export const SUB_AREAS = [
  { aliases: ['tiwariganj', 'tiwari ganj', 'तिवारीगंज'], name: 'Tiwariganj', locality: 'chinhat' },
  { aliases: ['krishna nagar', 'कृष्णा नगर'], name: 'Krishna Nagar', locality: 'alambagh' },
  { aliases: ['itaunja', 'इटौंजा'], name: 'Itaunja', locality: 'bkt' },
  { aliases: ['vibhuti khand', 'विभूति खंड'], name: 'Vibhuti Khand', locality: 'gomti_nagar' },
  { aliases: ['patrakarpuram', 'patrakar puram'], name: 'Patrakarpuram', locality: 'gomti_nagar' },
  { aliases: ['matiyari', 'मटियारी'], name: 'Matiyari', locality: 'chinhat' },
  { aliases: ['munshipulia', 'munshi pulia'], name: 'Munshipulia', locality: 'indiranagar' },
]

export const DISTRICTS = [
  ['lucknow', 'Lucknow'], ['लखनऊ', 'Lucknow'], ['kanpur', 'Kanpur Nagar'], ['varanasi', 'Varanasi'], ['banaras', 'Varanasi'],
  ['prayagraj', 'Prayagraj'], ['allahabad', 'Prayagraj'], ['agra', 'Agra'], ['gorakhpur', 'Gorakhpur'], ['meerut', 'Meerut'],
  ['ghaziabad', 'Ghaziabad'], ['noida', 'Gautam Buddh Nagar'], ['bareilly', 'Bareilly'], ['ayodhya', 'Ayodhya'], ['jhansi', 'Jhansi'],
  ['barabanki', 'Barabanki'], ['unnao', 'Unnao'], ['sitapur', 'Sitapur'],
]
