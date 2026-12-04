// Authentic Nigerian States, Delta State LGAs, Ughelli North Wards, and Polling Units

export const NIGERIAN_STATES: string[] = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

export const STATE_LGAS: Record<string, string[]> = {
  Delta: [
    'Aniocha North',
    'Aniocha South',
    'Bomadi',
    'Burutu',
    'Ethiope East',
    'Ethiope West',
    'Ika North East',
    'Ika South',
    'Isoko North',
    'Isoko South',
    'Ndokwa East',
    'Ndokwa West',
    'Okpe',
    'Oshimili North',
    'Oshimili South',
    'Patani',
    'Sapele',
    'Udu',
    'Ughelli North',
    'Ughelli South',
    'Ukwuani',
    'Uvwie',
    'Warri North',
    'Warri South',
    'Warri South West',
  ],
  Lagos: [
    'Agege', 'Ajeromi-Ifelodun', 'Alimosho', 'Amuwo-Odofin', 'Apapa', 'Badagry',
    'Epe', 'Eti-Osa', 'Ibeju-Lekki', 'Ifako-Ijaiye', 'Ikeja', 'Ikorodu',
    'Kosofe', 'Lagos Island', 'Lagos Mainland', 'Mushin', 'Ojo', 'Oshodi-Isolo',
    'Shomolu', 'Surulere',
  ],
  'FCT Abuja': [
    'Abaji', 'Abuja Municipal (AMAC)', 'Bwari', 'Gwagwalada', 'Kuje', 'Kwali',
  ],
  Rivers: [
    'Abua/Odual', 'Ahoada East', 'Ahoada West', 'Akuku-Toru', 'Andoni', 'Asari-Toru',
    'Bonny', 'Degema', 'Eleme', 'Emohua', 'Etche', 'Gokana', 'Ikwerre', 'Khana',
    'Obio/Akpor', 'Ogba/Egbema/Ndoni', 'Ogu/Bolo', 'Okrika', 'Omuma', 'Opobo/Nkoro',
    'Oyigbo', 'Port Harcourt', 'Tai',
  ],
  Edo: [
    'Akoko-Edo', 'Egor', 'Esan Central', 'Esan North-East', 'Esan South-East',
    'Esan West', 'Etsako Central', 'Etsako East', 'Etsako West', 'Igueben',
    'Ikpoba-Okha', 'Oredo', 'Orhionmwon', 'Ovia North-East', 'Ovia South-West',
    'Owan East', 'Owan West', 'Uhunmwonde',
  ],
  Bayelsa: [
    'Brass', 'Ekeremor', 'Kolokuma/Opokuma', 'Nembe', 'Ogbia', 'Sagbama',
    'Southern Ijaw', 'Yenagoa',
  ],
};

export const LGA_WARDS: Record<string, string[]> = {
  'Ughelli North': [
    'Ughelli I',
    'Ughelli II',
    'Ughelli III',
    'Agbarha-Otor',
    'Agbarho I',
    'Agbarho II',
    'Evwreni',
    'Ogor',
    'Orogun I',
    'Orogun II',
    'Uwheru',
  ],
  'Ughelli South': [
    'Arhavwarien', 'Effurun-Otor', 'Eghwu I', 'Eghwu II', 'Ekakpamre',
    'Jeremi I', 'Jeremi II', 'Jeremi III', 'Okparabe', 'Olomu I', 'Olomu II',
  ],
  'Ethiope East': [
    'Abraka I', 'Abraka II', 'Abraka III', 'Agbon I', 'Agbon II', 'Agbon III',
    'Agbon IV', 'Agbon V', 'Eku', 'Isiokolo', 'Kokori',
  ],
  Uvwie: [
    'Effurun I', 'Effurun II', 'Ekpan I', 'Ekpan II', 'Enerhen I', 'Enerhen II',
    'Jakpa', 'Okere-Urhobo', 'Sedco', 'Ugboroke',
  ],
  'Warri South': [
    'Avenue', 'Bowen', 'Ekurede', 'G.R.A', 'Igbudu', 'Obodo/Omadino',
    'Ode-Itsekiri', 'Ogunu/Ekurede-Urhobo', 'Okere', 'Pessu', 'Ubeji',
  ],
  'Oshimili South': [
    'Anwai/Ibusa', 'Cable Point', 'Ezenei', 'Okwe', 'Oko', 'Umuagu',
    'Umuda', 'Umuonaje', 'West End',
  ],
};

export const WARD_POLLING_UNITS: Record<string, string[]> = {
  'Ughelli III': [
    'PU 001 - Oharisi Primary School I, Ughelli',
    'PU 002 - Oharisi Primary School II, Ughelli',
    'PU 003 - Otovwodo / Market Road Junction',
    'PU 004 - Afiesere / Uloho Avenue I',
    'PU 005 - Afiesere / Uloho Avenue II',
    'PU 006 - Ekuigbo Primary School, Ughelli',
    'PU 007 - Isoko Road / Okorodafe Square',
    'PU 008 - Iwhrekpokpo Town Hall, Ughelli',
    'PU 009 - Oteri Community Hall, Ughelli',
    'PU 010 - Government College Gate, Ughelli',
    'PU 011 - Post Office / Market Square, Ughelli',
    'PU 012 - Agbarha Junction / Express Way',
  ],
  'Ughelli I': [
    'PU 001 - Otovwodo Town Hall I',
    'PU 002 - Otovwodo Primary School',
    'PU 003 - Oviri-Ogor Junction',
    'PU 004 - Central Motor Park Square',
  ],
  'Ughelli II': [
    'PU 001 - Ughelli Main Market Square',
    'PU 002 - Uduere / Mission Road',
    'PU 003 - Aladja Quarters Hall',
    'PU 004 - Adagwe Primary School',
  ],
  'Agbarha-Otor': [
    'PU 001 - Ovie Palace Square, Agbarha-Otor',
    'PU 002 - Agbarha-Otor Model Primary School',
    'PU 003 - Edjeba / Ehwahwa Hall',
  ],
  'Agbarho I': [
    'PU 001 - Agbarho Town Hall I',
    'PU 002 - Orhoakpo Primary School',
    'PU 003 - Ikweghwu / Oguname Square',
  ],
};
