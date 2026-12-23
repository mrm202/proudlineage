import type { TerminologyPackId } from '@proudlineage/contracts';
import type { PublicCalculatorStep } from '@proudlineage/kinship-engine';

export interface KinshipGuideEntry {
  slug: string;
  category: 'PATERNAL' | 'MATERNAL' | 'IN_LAW' | 'DESCENDANT';
  title: string;
  h1: string;
  metaDescription: string;
  quickAnswer: string;
  steps: PublicCalculatorStep[];
  culturalNote: string;
  faqs: Array<{ question: string; answer: string }>;
}

export const REGIONAL_PACK_LABELS: Array<{ id: TerminologyPackId; label: string; region: string }> = [
  { id: 'hi-IN-north', label: 'Hindi (North India)', region: 'Delhi, UP, MP, Rajasthan' },
  { id: 'hi-IN-bihari', label: 'Bihari / Bhojpuri', region: 'Bihar, Jharkhand, Eastern UP' },
  { id: 'mr-IN', label: 'Marathi', region: 'Maharashtra' },
  { id: 'gu-IN', label: 'Gujarati', region: 'Gujarat & Global Diaspora' },
  { id: 'ta-IN', label: 'Tamil', region: 'Tamil Nadu' },
  { id: 'pa-IN', label: 'Punjabi', region: 'Punjab & Diaspora' },
  { id: 'en-IN', label: 'Indian English', region: 'Global NRI' },
];

export const KINSHIP_GUIDES: KinshipGuideEntry[] = [
  {
    slug: 'fathers-elder-brothers-wife-in-hindi',
    category: 'PATERNAL',
    title: "Father's Elder Brother's Wife in Hindi (Tai / Badi Maa)",
    h1: "What is Father's Elder Brother's Wife Called in Hindi?",
    metaDescription:
      "Learn the exact Hindi & regional Indian terms for father's elder brother's wife (Tai, Badi Maa, Kaki, Periamma) across 7 languages.",
    quickAnswer:
      "In Hindi, your father's elder brother's wife is called Tai (ताई) or Tai ji, and Badi Maa (बड़ी माँ) in Bihar/UP. In Tamil she is Periamma, while in Marathi and Gujarati she is commonly called Kaki or Moti Kaki.",
    steps: ['FATHER', 'ELDER_BROTHER', 'WIFE'],
    culturalNote:
      'North Indian kinship distinguishes seniority among paternal uncles. Your father’s elder brother is Tau, and his wife is respectfully called Tai ji or Badi Maa.',
    faqs: [
      {
        question: "What do you call your father's elder brother's wife in Hindi?",
        answer: 'In standard North Hindi, she is called Tai (ताई) or Tai ji, and affectionately Badi Maa (बड़ी माँ) in parts of Bihar and UP.',
      },
      {
        question: 'Is Tai different from Chachi in Indian families?',
        answer: "Yes. Tai is married to your father's older brother (Tau), whereas Chachi is married to your father's younger brother (Chacha).",
      },
    ],
  },
  {
    slug: 'fathers-younger-brother-in-hindi',
    category: 'PATERNAL',
    title: "Father's Younger Brother in Hindi (Chacha / Kaka)",
    h1: "What is Father's Younger Brother Called in Hindi?",
    metaDescription:
      "Discover what father's younger brother is called in Hindi (Chacha), Marathi (Kaka), Tamil (Chithappa), Gujarati, and Punjabi.",
    quickAnswer:
      "In Hindi, your father's younger brother is called Chacha (चाचा) or Chacha ji. In Marathi and Gujarati he is called Kaka (काका), and in Tamil he is called Chithappa (சித்தப்பா).",
    steps: ['FATHER', 'YOUNGER_BROTHER'],
    culturalNote:
      'Unlike English where both are simply "uncle", South Asian families separate younger paternal uncle (Chacha / Chithappa) from elder paternal uncle (Tau / Periyappa).',
    faqs: [
      {
        question: "What is father's younger brother called in Hindi?",
        answer: 'He is called Chacha (चाचा) or Chacha ji in North Hindi, and Kaka (काका) in Marathi and Gujarati.',
      },
      {
        question: 'How does twin birth order affect Tau vs Chacha?',
        answer: 'If your father and uncle are twins, whichever twin was born earlier is senior — making him Tau to the younger twin’s children.',
      },
    ],
  },
  {
    slug: 'fathers-younger-brothers-wife-in-hindi',
    category: 'PATERNAL',
    title: "Father's Younger Brother's Wife in Hindi (Chachi / Kaki)",
    h1: "What is Father's Younger Brother's Wife Called in Hindi?",
    metaDescription:
      "Find out what father's younger brother's wife is called across Hindi (Chachi), Marathi (Kaki), Tamil (Chithi), Gujarati, and Punjabi.",
    quickAnswer:
      "In Hindi, your father's younger brother's wife is called Chachi (चाची) or Chachi ji. In Marathi and Gujarati she is called Kaki (काकी), and in Tamil she is Chithi (சித்தி).",
    steps: ['FATHER', 'YOUNGER_BROTHER', 'WIFE'],
    culturalNote: 'Chachi ji is the wife of Chacha ji (your father’s younger brother).',
    faqs: [
      {
        question: "What is Chachi in English?",
        answer: 'Chachi is your paternal aunt by marriage — specifically your father’s younger brother’s wife.',
      },
    ],
  },
  {
    slug: 'fathers-elder-brother-in-hindi',
    category: 'PATERNAL',
    title: "Father's Elder Brother in Hindi (Tau / Bade Papa)",
    h1: "What is Father's Elder Brother Called in Hindi?",
    metaDescription:
      "Exact Hindi, Bihari, Marathi, Gujarati, Tamil, and Punjabi terms for your father's older brother (Tau, Bade Papa, Periyappa).",
    quickAnswer:
      "Your father's elder brother is called Tau (ताऊ) or Bade Papa (बड़े पापा) in Hindi, Periyappa in Tamil, and Mota Kaka / Kaka in Gujarati and Marathi.",
    steps: ['FATHER', 'ELDER_BROTHER'],
    culturalNote:
      'In joint families, Tau ji holds senior family authority second only to Dada ji and is often called Bade Papa or Badke Babuji.',
    faqs: [
      {
        question: 'What is the difference between Tau and Chacha?',
        answer: 'Tau (ताऊ) is your father’s older brother; Chacha (चाचा) is your father’s younger brother.',
      },
    ],
  },
  {
    slug: 'fathers-sister-in-hindi',
    category: 'PATERNAL',
    title: "Father's Sister in Hindi (Bua / Atya / Fai)",
    h1: "What is Father's Sister Called in Hindi?",
    metaDescription:
      "Find out what father's sister (paternal aunt) is called across Hindi (Bua), Marathi (Atya), Gujarati (Fai), Tamil (Athai), and Punjabi (Bhua).",
    quickAnswer:
      "In Hindi, your father's sister is called Bua (बुआ) or Phuphi. She is called Atya (आत्या) in Marathi, Fai/Foiba in Gujarati, Bhua in Punjabi, and Athai in Tamil.",
    steps: ['FATHER', 'SISTER'],
    culturalNote:
      'Your father’s sister (Bua) holds treasured ceremonial roles during Indian weddings and Raksha Bandhan.',
    faqs: [
      {
        question: "What is father's sister called in Hindi vs Marathi?",
        answer: 'In Hindi she is called Bua (बुआ); in Marathi she is Atya (आत्या); and in Gujarati she is Fai / Foiba.',
      },
    ],
  },
  {
    slug: 'fathers-sisters-husband-in-hindi',
    category: 'PATERNAL',
    title: "Father's Sister's Husband in Hindi (Fufa / Phupha)",
    h1: "What is Father's Sister's Husband Called in Hindi?",
    metaDescription:
      "Learn the exact Indian terms for father's sister's husband (Fufa ji, Phupha, Mama/Aatobaa, Fua) across 7 regional languages.",
    quickAnswer:
      "Your father's sister's husband is called Fufa or Phupha (फूफा) in Hindi, Phuphad in Punjabi, and Fuva in Gujarati.",
    steps: ['FATHER', 'SISTER', 'HUSBAND'],
    culturalNote:
      'Fufa ji (फूफा जी) is married to your Bua ji and sits in a respected honored guest role at North Indian weddings.',
    faqs: [
      {
        question: 'Who is Fufa ji in a Hindu family?',
        answer: 'Fufa ji is your paternal aunt’s husband (your father’s sister’s husband).',
      },
    ],
  },
  {
    slug: 'paternal-grandfather-dada-in-hindi',
    category: 'PATERNAL',
    title: "Father's Father in Hindi (Dada / Ajoba)",
    h1: "What is Father's Father Called in Hindi?",
    metaDescription:
      "Compare Dada (paternal grandfather) vs Nana (maternal grandfather) across Hindi, Marathi (Ajoba), Gujarati (Dada), Tamil (Thatha), and Punjabi.",
    quickAnswer:
      "Your father's father is called Dada (दादा) or Baba in Hindi, Ajoba (आजोबा) in Marathi, Dada in Gujarati/Punjabi, and Thatha in Tamil.",
    steps: ['FATHER', 'FATHER'],
    culturalNote:
      'Indian kinship keeps Dadihal (paternal grandparents: Dada & Dadi) distinct from Nanihal (maternal grandparents: Nana & Nani).',
    faqs: [
      {
        question: 'What is the difference between Dada and Nana?',
        answer: 'Dada (दादा) is your father’s father; Nana (नाना) is your mother’s father.',
      },
    ],
  },
  {
    slug: 'paternal-grandmother-dadi-in-hindi',
    category: 'PATERNAL',
    title: "Father's Mother in Hindi (Dadi / Aaji)",
    h1: "What is Father's Mother Called in Hindi?",
    metaDescription:
      "Exact regional Indian names for father's mother (Dadi, Dadi Maa, Aaji, Baa, Paati) across 7 languages.",
    quickAnswer:
      "Your father's mother is called Dadi (दादी) in Hindi and Punjabi, Aaji (आजी) in Marathi, Baa / Dadi in Gujarati, and Paati in Tamil.",
    steps: ['FATHER', 'MOTHER'],
    culturalNote: 'Dadi Maa is your paternal grandmother.',
    faqs: [
      {
        question: 'How is Dadi different from Nani?',
        answer: 'Dadi (दादी) is your father’s mother; Nani (नानी) is your mother’s mother.',
      },
    ],
  },
  {
    slug: 'mothers-brother-in-hindi',
    category: 'MATERNAL',
    title: "Mother's Brother in Hindi (Mama ji)",
    h1: "What is Mother's Brother Called in Hindi?",
    metaDescription:
      "Learn the Hindi, Marathi, Gujarati, Tamil, and Punjabi terms for mother's brother (Mama ji).",
    quickAnswer:
      "Your mother's brother is called Mama (मामा) or Mama ji in Hindi, Marathi, Gujarati, and Punjabi, and Maama (மாமா) in Tamil.",
    steps: ['MOTHER', 'ELDER_BROTHER'],
    culturalNote:
      'Your mother’s brother is Mama (मामा) regardless of age seniority in most North Indian families, and performs the traditional Bhaat/Mayra wedding blessing.',
    faqs: [
      {
        question: 'Is Mama maternal or paternal uncle in Hindi?',
        answer: 'Mama (मामा) is always your maternal uncle (your mother’s brother). Paternal uncles are Tau or Chacha.',
      },
    ],
  },
  {
    slug: 'mothers-brothers-wife-in-hindi',
    category: 'MATERNAL',
    title: "Mother's Brother's Wife in Hindi (Mami)",
    h1: "What is Mother's Brother's Wife Called in Hindi?",
    metaDescription:
      "Exact regional names for mother's brother's wife (Mami) across Hindi, Bihari, Marathi, Gujarati, Punjabi, and Tamil.",
    quickAnswer:
      "Your mother's brother's wife is called Mami (मामी) or Mami ji across Hindi, Bihari, Marathi, Gujarati, and Punjabi, and Maami in Tamil.",
    steps: ['MOTHER', 'ELDER_BROTHER', 'WIFE'],
    culturalNote: 'Mami ji (मामी जी) is your Mama’s wife on your maternal (Nanihal) side.',
    faqs: [
      {
        question: "What is mother's brother's wife called in Hindi?",
        answer: 'She is called Mami (मामी) or Mami ji across Hindi, Marathi, Gujarati, and Punjabi.',
      },
    ],
  },
  {
    slug: 'mothers-sister-in-hindi',
    category: 'MATERNAL',
    title: "Mother's Sister in Hindi (Mausi / Mavshi)",
    h1: "What is Mother's Sister Called in Hindi?",
    metaDescription:
      "Find regional Indian words for mother's sister (Mausi, Mavshi, Mashi, Chithi) across all 7 languages.",
    quickAnswer:
      "Your mother's sister is called Mausi (मौसी) in Hindi, Mavshi (मावशी) in Marathi, Masi in Gujarati and Punjabi, and Periamma or Chithi in Tamil.",
    steps: ['MOTHER', 'SISTER'],
    culturalNote: 'Mausi (मौसी) literally translates in folk tradition as "Maa jaisi" — like a second mother.',
    faqs: [
      {
        question: "What is mother's sister called in Hindi vs Marathi?",
        answer: 'She is Mausi (मौसी) in Hindi, Mavshi (मावशी) in Marathi, and Masi in Gujarati/Punjabi.',
      },
    ],
  },
  {
    slug: 'mothers-sisters-husband-in-hindi',
    category: 'MATERNAL',
    title: "Mother's Sister's Husband in Hindi (Mausa ji)",
    h1: "What is Mother's Sister's Husband Called in Hindi?",
    metaDescription:
      "Discover what your mother's sister's husband is called across Hindi (Mausa), Marathi, Gujarati (Masa), and Punjabi (Masar).",
    quickAnswer:
      "Your mother's sister's husband is called Mausa (मौसा) or Mausa ji in Hindi, Masar in Punjabi, and Masa in Gujarati.",
    steps: ['MOTHER', 'SISTER', 'HUSBAND'],
    culturalNote: 'Your Mausi’s husband is respectfully called Mausa ji (मौसा जी), Masar ji in Punjabi, or Masa in Gujarati.',
    faqs: [
      {
        question: "What do you call mother's sister's husband in Hindi?",
        answer: 'He is called Mausa (मौसा) or Mausa ji in Hindi.',
      },
    ],
  },
  {
    slug: 'maternal-grandfather-nana-in-hindi',
    category: 'MATERNAL',
    title: "Mother's Father in Hindi (Nana / Ajoba)",
    h1: "What is Mother's Father Called in Hindi?",
    metaDescription:
      "Discover what your mother's father is called across Hindi (Nana), Marathi (Ajoba), Gujarati, Punjabi, and Tamil.",
    quickAnswer:
      "Your mother's father is called Nana (नाना) or Nana ji in Hindi, Gujarati, and Punjabi, Ajoba in Marathi, and Thatha in Tamil.",
    steps: ['MOTHER', 'FATHER'],
    culturalNote: 'Nana ji is your maternal grandfather — head of the Nanihal side.',
    faqs: [
      {
        question: "What is mother's father called in Hindi?",
        answer: 'He is called Nana (नाना) or Nana ji.',
      },
    ],
  },
  {
    slug: 'maternal-grandmother-nani-in-hindi',
    category: 'MATERNAL',
    title: "Mother's Mother in Hindi (Nani / Aaji)",
    h1: "What is Mother's Mother Called in Hindi?",
    metaDescription:
      "Compare Nani (mother's mother) across Hindi, Bihari, Marathi (Aaji), Gujarati, Punjabi, and Tamil (Paati).",
    quickAnswer:
      "Your mother's mother is called Nani (नानी) or Nani Maa in Hindi, Gujarati, and Punjabi, Aaji in Marathi, and Paati in Tamil.",
    steps: ['MOTHER', 'MOTHER'],
    culturalNote: 'Nani Maa is your maternal grandmother on your mother’s side.',
    faqs: [
      {
        question: 'Who is Nani in an Indian family?',
        answer: 'Nani (नानी) is your mother’s mother (maternal grandmother).',
      },
    ],
  },
  {
    slug: 'husbands-younger-brother-in-hindi',
    category: 'IN_LAW',
    title: "Husband's Younger Brother in Hindi (Devar)",
    h1: "What is Husband's Younger Brother Called in Hindi?",
    metaDescription:
      "Learn why husband's younger brother is called Devar (देवर) while older brother is Jeth (जेठ) across North India.",
    quickAnswer:
      "In Hindi, a husband's younger brother is called Devar (देवर). In Marathi he is Dir (दीर), in Gujarati Diyar, and in Punjabi Deor.",
    steps: ['HUSBAND', 'YOUNGER_BROTHER'],
    culturalNote:
      'In-law titles invert respect and playful warmth based on birth order relative to the spouse: older is Jeth (जेठ), younger is Devar (देवर).',
    faqs: [
      {
        question: 'What is the difference between Devar and Jeth?',
        answer: 'Devar (देवर) is your husband’s younger brother; Jeth (जेठ) is your husband’s older brother.',
      },
    ],
  },
  {
    slug: 'husbands-elder-brother-in-hindi',
    category: 'IN_LAW',
    title: "Husband's Elder Brother in Hindi (Jeth ji)",
    h1: "What is Husband's Elder Brother Called in Hindi?",
    metaDescription:
      "Exact regional names for husband's elder brother (Jeth, Bhaisur, Dir, Jethu) across 7 Indian & NRI kinship packs.",
    quickAnswer:
      "Your husband's elder brother is called Jeth (जेठ) in Hindi and Gujarati, Bhaisur in Bhojpuri/Bihari, and Jeth ji in Punjabi.",
    steps: ['HUSBAND', 'ELDER_BROTHER'],
    culturalNote: 'Jeth ji is treated with senior elder formality inside traditional Indian households.',
    faqs: [
      {
        question: "What is husband's older brother called in Hindi?",
        answer: 'He is called Jeth (जेठ) or Bhaisur in Bhojpuri/Bihari.',
      },
    ],
  },
  {
    slug: 'husbands-sister-in-hindi',
    category: 'IN_LAW',
    title: "Husband's Sister in Hindi (Nanad)",
    h1: "What is Husband's Sister Called in Hindi?",
    metaDescription:
      "Learn what husband's sister is called in Hindi (Nanad), Marathi (Nananda), Gujarati (Nanand), Tamil, and Punjabi.",
    quickAnswer:
      "Your husband's sister is called Nanad (ननद) in Hindi, Nanand in Gujarati and Marathi, and Nanaan in Punjabi.",
    steps: ['HUSBAND', 'SISTER'],
    culturalNote:
      'Nanad (ननद) is your husband’s sister and plays playful ceremonial roles such as hiding the groom’s shoes or blessing the new bride.',
    faqs: [
      {
        question: "What is husband's sister called in Hindi?",
        answer: 'She is called Nanad (ननद) or Nanand.',
      },
    ],
  },
  {
    slug: 'wifes-brother-in-hindi',
    category: 'IN_LAW',
    title: "Wife's Brother in Hindi (Sala)",
    h1: "What is Wife's Brother Called in Hindi?",
    metaDescription:
      "Check the exact Indian kinship titles for wife's brother (Sala, Mehuna, Machaan) across 7 regional languages.",
    quickAnswer:
      "Your wife's brother is called Sala (साला) in Hindi, Bihari, and Gujarati, Mehuna (मेहुणा) in Marathi, and Machaan in Tamil.",
    steps: ['WIFE', 'ELDER_BROTHER'],
    culturalNote: 'Wife’s brother is Sala (साला) in Hindi/Bihari, Mehuna in Marathi, and Machaan in Tamil.',
    faqs: [
      {
        question: "What is wife's brother called in Hindi vs Marathi?",
        answer: 'In Hindi he is Sala (साला) and in Marathi he is Mehuna (मेहुणा).',
      },
    ],
  },
  {
    slug: 'wifes-sister-in-hindi',
    category: 'IN_LAW',
    title: "Wife's Sister in Hindi (Sali)",
    h1: "What is Wife's Sister Called in Hindi?",
    metaDescription:
      "Learn what wife's sister is called in Hindi (Sali), Marathi (Mehuni), Gujarati, Tamil, and Punjabi.",
    quickAnswer:
      "Your wife's sister is called Sali (साली) in Hindi, Bihari, and Gujarati, and Mehuni (मेहुणी) in Marathi.",
    steps: ['WIFE', 'SISTER'],
    culturalNote: 'Sali ji often leads the playful Joota Chupai tradition at North Indian weddings.',
    faqs: [
      {
        question: "What is wife's sister called in Marathi vs Hindi?",
        answer: 'She is Sali (साली) in Hindi and Mehuni (मेहुणी) in Marathi.',
      },
    ],
  },
  {
    slug: 'elder-brothers-wife-in-hindi',
    category: 'IN_LAW',
    title: "Elder Brother's Wife in Hindi (Bhabhi / Vahini)",
    h1: "What is Elder Brother's Wife Called in Hindi?",
    metaDescription:
      "Exact terms for brother's wife across India: Bhabhi in Hindi, Vahini in Marathi, Bhabi in Gujarati, Anni in Tamil, and Bhojai.",
    quickAnswer:
      "In Hindi, your elder brother's wife is called Bhabhi (भाभी) or Bhauji. She is Vahini (वहिनी) in Marathi, Bhabi in Gujarati/Punjabi, and Anni in Tamil.",
    steps: ['ELDER_BROTHER', 'WIFE'],
    culturalNote: 'Bhabhi holds a deeply affectionate sister-like role in Indian families.',
    faqs: [
      {
        question: "What is elder brother's wife called in Marathi?",
        answer: 'In Marathi she is called Vahini (वहिनी).',
      },
    ],
  },
  {
    slug: 'sisters-husband-in-hindi',
    category: 'IN_LAW',
    title: "Sister's Husband in Hindi (Jija / Behnoi)",
    h1: "What is Sister's Husband Called in Hindi?",
    metaDescription:
      "Learn what sister's husband is called across Hindi (Jija / Behnoi), Marathi (Bhavoji), Gujarati (Banevi), Punjabi, and Tamil (Athaan).",
    quickAnswer:
      "In Hindi, your sister's husband is called Jija (जीजा) or Behnoi (बहनोई). In Marathi he is Bhavoji, and in Gujarati he is Banevi.",
    steps: ['SISTER', 'HUSBAND'],
    culturalNote: 'Jija ji or Behnoi is an honored relative on the bride’s side.',
    faqs: [
      {
        question: "What is the difference between Jija and Behnoi?",
        answer: 'Both refer to sister’s husband in Hindi; Jija is typically used for an older sister’s husband while Behnoi works generally.',
      },
    ],
  },
  {
    slug: 'sons-wife-in-hindi',
    category: 'IN_LAW',
    title: "Son's Wife in Hindi (Bahu / Putra-Vadhu)",
    h1: "What is Son's Wife (Daughter-in-Law) Called in Hindi?",
    metaDescription:
      "Exact regional Indian names for daughter-in-law (son's wife): Bahu in Hindi, Soon in Marathi, Vahu in Gujarati, Marumagal in Tamil, and Nuh in Punjabi.",
    quickAnswer:
      "Your son's wife (daughter-in-law) is called Bahu (बहू) or Putra-Vadhu in Hindi, Soon (सून) in Marathi, Vahu in Gujarati, Nuh in Punjabi, and Marumagal in Tamil.",
    steps: ['SON', 'WIFE'],
    culturalNote: 'Bahu ji or Putoh (in Bihari) welcomes the next generation into the household.',
    faqs: [
      {
        question: 'What is daughter-in-law called in Hindi and Marathi?',
        answer: 'She is called Bahu (बहू) in Hindi and Soon (सून) in Marathi.',
      },
    ],
  },
  {
    slug: 'daughters-husband-in-hindi',
    category: 'IN_LAW',
    title: "Daughter's Husband in Hindi (Damad / Jawai)",
    h1: "What is Daughter's Husband (Son-in-Law) Called in Hindi?",
    metaDescription:
      "Learn what daughter's husband is called in Hindi (Damad), Marathi (Jawai), Gujarati (Jamai), Punjabi (Jawai), and Tamil (Marumagan).",
    quickAnswer:
      "Your daughter's husband (son-in-law) is called Damad (दामाद) in Hindi, Jawai (जावई) in Marathi and Punjabi, Jamai in Gujarati, and Marumagan in Tamil.",
    steps: ['DAUGHTER', 'HUSBAND'],
    culturalNote: 'Damad ji is honored in Indian family hospitality across every region.',
    faqs: [
      {
        question: 'What is son-in-law called in Hindi vs Marathi?',
        answer: 'In Hindi he is called Damad (दामाद) or Jamai, and in Marathi he is Jawai (जावई).',
      },
    ],
  },
  {
    slug: 'brothers-son-in-hindi',
    category: 'DESCENDANT',
    title: "Brother's Son in Hindi (Bhatija)",
    h1: "What is Brother's Son (Nephew) Called in Hindi?",
    metaDescription:
      "Distinguish Bhatija (brother's son) from Bhanja (sister's son) across Hindi, Marathi, Gujarati, Tamil, and Punjabi.",
    quickAnswer:
      "In Hindi, your brother's son is called Bhatija (भतीजा), whereas your sister's son is called Bhanja (भांजा). In Marathi, brother's son is Putanya.",
    steps: ['ELDER_BROTHER', 'SON'],
    culturalNote: 'Indian kinship clearly distinguishes fraternal nephew (Bhatija) from sororal nephew (Bhanja).',
    faqs: [
      {
        question: 'What is the difference between Bhatija and Bhanja?',
        answer: 'Bhatija (भतीजा) is your brother’s son; Bhanja (भांजा) is your sister’s son.',
      },
    ],
  },
  {
    slug: 'brothers-daughter-in-hindi',
    category: 'DESCENDANT',
    title: "Brother's Daughter in Hindi (Bhatiji)",
    h1: "What is Brother's Daughter (Niece) Called in Hindi?",
    metaDescription:
      "Compare Bhatiji (brother's daughter) vs Bhanji (sister's daughter) in Hindi, Marathi, Gujarati, and Punjabi.",
    quickAnswer:
      "Your brother's daughter is called Bhatiji (भतीजी) in Hindi and Punjabi, and Putani in Marathi, distinguishing her from sister's daughter (Bhanji).",
    steps: ['ELDER_BROTHER', 'DAUGHTER'],
    culturalNote: 'Bhatiji is the niece via your brother’s lineage.',
    faqs: [
      {
        question: 'How is Bhatiji different from Bhanji?',
        answer: 'Bhatiji is your brother’s daughter; Bhanji is your sister’s daughter.',
      },
    ],
  },
  {
    slug: 'sisters-son-in-hindi',
    category: 'DESCENDANT',
    title: "Sister's Son in Hindi (Bhanja)",
    h1: "What is Sister's Son (Nephew) Called in Hindi?",
    metaDescription:
      "Exact regional names for sister's son: Bhanja in Hindi, Bhacha in Marathi, Bhanjo in Gujarati, Bhanja in Punjabi.",
    quickAnswer:
      "Your sister's son is called Bhanja (भांजा) in Hindi and Punjabi, Bhacha (भाचा) in Marathi, and Bhanjo in Gujarati.",
    steps: ['SISTER', 'SON'],
    culturalNote: 'Bhanja holds an especially blessed ceremonial status as a Mama’s nephew in Indian households.',
    faqs: [
      {
        question: 'Who is Bhanja in English?',
        answer: 'Bhanja (भांजा) is your nephew — specifically your sister’s son.',
      },
    ],
  },
  {
    slug: 'sisters-daughter-in-hindi',
    category: 'DESCENDANT',
    title: "Sister's Daughter in Hindi (Bhanji)",
    h1: "What is Sister's Daughter (Niece) Called in Hindi?",
    metaDescription:
      "Learn regional terms for sister's daughter (Bhanji, Bhachi, Bhanji) across Hindi, Marathi, Gujarati, Punjabi, and Tamil.",
    quickAnswer:
      "Your sister's daughter is called Bhanji (भांजी) in Hindi and Punjabi, Bhachi (भाची) in Marathi, and Bhanji in Gujarati.",
    steps: ['SISTER', 'DAUGHTER'],
    culturalNote: 'Bhanji is your niece via your sister, making you her Mama or Mausi.',
    faqs: [
      {
        question: "What is sister's daughter called in Hindi?",
        answer: 'She is called Bhanji (भांजी).',
      },
    ],
  },
];

export const KINSHIP_GUIDE_BY_SLUG = new Map(KINSHIP_GUIDES.map((g) => [g.slug, g]));
