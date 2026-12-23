export type QnaCategory =
  | 'Origins, Ethics & History'
  | 'Gotras & Pravaras'
  | 'Casts & Lineages'
  | 'Regional Customs'
  | 'Marriage & Genealogy Rules'
  | 'History & Luminaries';

export interface CasteGotraQnaItem {
  id: string;
  category: QnaCategory;
  question: string;
  answer: string;
}

export const QNA_CATEGORIES: readonly QnaCategory[] = [
  'Origins, Ethics & History',
  'Gotras & Pravaras',
  'Casts & Lineages',
  'Regional Customs',
  'Marriage & Genealogy Rules',
  'History & Luminaries',
];

export const CASTE_GOTRA_QNA: CasteGotraQnaItem[] = [
  // -------------------------------------------------------------------------
  // 0. Origins, Ethics & History (14 items)
  // -------------------------------------------------------------------------
  {
    id: 'oh-1',
    category: 'Origins, Ethics & History',
    question: 'Is ProudLineage promoting casteism, superiority, or caste-based discrimination?',
    answer:
      'No — strictly never. ProudLineage completely rejects caste hierarchy, discrimination, prejudice, or claims of superiority by birth. We include Cast, Jati, Gotra, and Surname encyclopedias solely as neutral cultural, historical, and genealogical documentation so every family can preserve its migration history, regional customs, and traditional kinship vocabulary with equal dignity and mutual respect.',
  },
  {
    id: 'oh-2',
    category: 'Origins, Ethics & History',
    question: 'Why does a modern genealogy app record Cast, Gotra, and surnames if all people are equal?',
    answer:
      'Understanding historical genealogy does not mean endorsing hierarchy. Across India and the diaspora, old wedding cards, temple Panda Bahis, village land records, and naming traditions rely on Gotra, Jati, Kuldevi, and surname clues to verify ancestors and avoid close-kin marriage (exogamy). Recording these fields neutrally helps families trace real migration paths and document half-forgotten roots without ranking any community.',
  },
  {
    id: 'oh-3',
    category: 'Origins, Ethics & History',
    question: 'When and how did the Gotra system originate in ancient India?',
    answer:
      'The term "Gotra" appears in the Rigveda (~1500–1200 BCE) in the literal sense of a "cow enclosure" or shared clan shelter. Between the Later Vedic period (~1000–600 BCE) and the Sutra period (~600–200 BCE), texts such as the Atharvaveda, Brahmanas, and the Baudhayana and Ashvalayana Srauta Sutras formalized Gotra into exogamous patrilineal sage-clans descending from the Sapta-Rishis (and Agastya) specifically to organize rituals and prevent marriage among close paternal kin.',
  },
  {
    id: 'oh-4',
    category: 'Origins, Ethics & History',
    question: 'When did the Caste (Varna and Jati) system begin, and how did it evolve over time?',
    answer:
      'Historians distinguish multiple stages: (1) Early Rigvedic period (~1500–1000 BCE), where pastoral groups were relatively fluid and occupational roles were not strictly inherited; (2) Later Vedic period (~1000–500 BCE), following the Purusha Sukta (Rigveda 10.90), when the four-fold Varna framework grew ritualized; (3) Post-Mauryan & Gupta eras (~200 BCE – 600 CE), when localized occupational guilds, clans, and regional groups solidified into endogamous birth-based Jatis; and (4) the 1871–1931 British colonial censuses, which classified, ranked, and froze thousands of diverse, previously fluid communities into rigid administrative lists.',
  },
  {
    id: 'oh-5',
    category: 'Origins, Ethics & History',
    question: 'Were professions hereditary in the earliest Vedic period?',
    answer:
      'No! Rigveda 9.112.3 explicitly shows that early families mixed occupations without caste barriers: a single hymn poet says, "I am a composer of hymns, my father is a physician (bhishaj), and my mother grinds grain on stone (upalaprakshini)." Hereditary birth-restriction developed much later across the Later Vedic and Dharmashastra centuries.',
  },
  {
    id: 'oh-6',
    category: 'Origins, Ethics & History',
    question: 'Why are Gotra rules exogamous (marry outside) while Jati became endogamous (marry inside)?',
    answer:
      'Anthropologically, the two rules pushed in opposite directions: Gotra prevented close inbreeding within a shared paternal clan (prohibiting Sagotra marriage), while Jati emerged out of occupational guilds, shared dialects, regional food customs, and village trade networks that encouraged marrying within familiar community clusters.',
  },
  {
    id: 'oh-7',
    category: 'Origins, Ethics & History',
    question: 'What do modern population genetics and DNA studies tell us about Indian castes and Gotras?',
    answer:
      'Peer-reviewed genomic research (e.g., Reich, Moorjani, Thangaraj, and Lalji Singh) demonstrates that almost all Indian populations share deep ancient ancestry combining Ancient Ancestral South Indians (AASI), Indus/Iranian-related agriculturalists, and Steppe pastoralists, and that strict Jati-level endogamy intensified roughly 1,900 to 2,000 years ago during the early first millennium CE — proving Indian communities are deeply intertwined rather than separate origins.',
  },
  {
    id: 'oh-8',
    category: 'Origins, Ethics & History',
    question: 'How did Buddhism, Jainism, and the Bhakti and Sikh movements challenge caste discrimination?',
    answer:
      'From the 6th century BCE onward, Gautama Buddha and Mahavira rejected birth-based superiority, teaching that ethical conduct ("shila") — not birth — defines nobility. Later, medieval Bhakti saints like Kabir, Ravidas, Tukaram, Basavanna, Meera, Chokhamela, and the Sikh Gurus (establishing Langar and Panj Pyare) along with modern reformers like Jyotirao Phule, Sree Narayana Guru, and Dr. B. R. Ambedkar championed human equality across every community.',
  },
  {
    id: 'oh-9',
    category: 'Origins, Ethics & History',
    question: 'How did Indian surnames originate if ancient Indians mainly used personal names and Gotras?',
    answer:
      'Most modern Indian surnames crystallized over the past 400–900 years from: (1) Vedic/craft occupations (Sharma, Acharya, Kulkarni, Patwari, Lohar, Soni); (2) ancestral villages or estates (Gokhale, Deshmukh, -kar in Maharashtra, -wala in Gujarat, Telugu Intiperu, Kerala Tharavad); (3) medieval royal or revenue offices (Choudhary, Zamindar, Deshpande, Rao, Nayak); and (4) 19th-century census, school, and passport standardization.',
  },
  {
    id: 'oh-10',
    category: 'Origins, Ethics & History',
    question: 'Can a family use ProudLineage if they do not believe in caste or come from an inter-caste / secular background?',
    answer:
      'Yes, 100%. Every Cast, Sub-Cast, Gotra, and Kuldevi field is completely optional. Families with inter-caste, multi-faith, adopted, or non-traditional roots can leave any label blank, write their own custom origin story in My History, and use the full Global and 7-language Kinship Tree freely.',
  },
  {
    id: 'oh-11',
    category: 'Origins, Ethics & History',
    question: 'How does the Indian Constitution view caste identity today?',
    answer:
      'Article 15 of the Constitution of India strictly prohibits discrimination on grounds of religion, race, caste, sex, or place of birth, and Article 17 abolished untouchability completely. ProudLineage honors this constitutional commitment: cultural lineage is preserved purely as educational family history, never as social status.',
  },
  {
    id: 'oh-12',
    category: 'Origins, Ethics & History',
    question: 'Could communities or clans historically change Varna, Jati, or Gotra over centuries?',
    answer:
      'Yes. Historical inscriptions and Sanskrit texts document guilds migrating regions and adopting new local Jati identities, warrior or forest chieftains gaining Kshatriya genealogies, non-Brahmin lineages adopting their Purohit’s Vedic Gotra, and entire artisan groups elevating or renaming their community traditions across dynasties.',
  },
  {
    id: 'oh-13',
    category: 'Origins, Ethics & History',
    question: 'Are tribal (Adivasi) clans and village lineages treated with the same respect as Vedic Gotras on ProudLineage?',
    answer:
      'Yes! India’s indigenous Adivasi totemic clans (such as Gond Phratries/Sagas, Santhal Paris like Hansda, Murmu, Soren, Tudu, and Munda Kilis), Khap clans, and 96 Kuli lineages represent some of the oldest continuous genealogical heritage in South Asia and are indexed side-by-side without hierarchy.',
  },
  {
    id: 'oh-14',
    category: 'Origins, Ethics & History',
    question: 'What if I notice an insensitive stereotype or inaccurate historical summary in an open directory entry?',
    answer:
      'Community encyclopedia entries pulled from Wikipedia/Wiktionary reflect public reference articles, while ProudLineage’s curated guides follow neutral anthropological tone. Families can report any inaccurate, outdated, or disrespectful text for prompt review and correction.',
  },
  // -------------------------------------------------------------------------
  // 1. Gotras & Pravaras (22 items)
  // -------------------------------------------------------------------------
  {
    id: 'gq-1',
    category: 'Gotras & Pravaras',
    question: 'What does the Sanskrit word "Gotra" literally mean?',
    answer:
      'In Vedic Sanskrit, "Go" refers to cattle/protection and "Tra" means shelter or enclosure. Over time, Gotra came to signify a protected ancestral enclosure or unbroken patrilineal clan tracing back to an original Vedic sage (Rishi) or founding ancestor.',
  },
  {
    id: 'gq-2',
    category: 'Gotras & Pravaras',
    question: 'Who are the original Sapta-Rishis (Seven Root Sages) of the Gotra system?',
    answer:
      'According to the Baudhayana and Ashvalayana Srauta Sutras, the seven foundational sages are Vishwamitra, Jamadagni (representing Bhrigu), Bharadwaja, Gautama, Atri, Vasishtha, and Kashyapa — with Sage Agastya often counted as the eighth root seer (Ashta Mula Rishis).',
  },
  {
    id: 'gq-3',
    category: 'Gotras & Pravaras',
    question: 'How many primary classical Vedic Gotras exist in traditional texts?',
    answer:
      'While hundreds of sub-gotras exist regionally, canonical handbooks like the Gotra-Pravara-Manjari organize classical Vedic lineages into 49 primary Gotra groups branching from the 7 or 8 root Rishis.',
  },
  {
    id: 'gq-4',
    category: 'Gotras & Pravaras',
    question: 'What is a "Pravara" and how is it different from Gotra?',
    answer:
      'Gotra names your primary clan ancestor, whereas Pravara lists the 1, 2, 3, or 5 most illustrious Rishis in your direct spiritual/lineage ascent. Both are recited together during ceremonial introductions (Abhivadana) and Sankalpa.',
  },
  {
    id: 'gq-5',
    category: 'Gotras & Pravaras',
    question: 'What do Ekarshi, Trirshi, Pancharshi, and Saptarshi Pravara mean?',
    answer:
      'They indicate how many ancestral sages are invoked in a lineage’s Pravara: 1 sage (Ekarshi, e.g., Vasishtha Proper), 3 sages (Trirshi, most common, e.g., Bharadwaj), 5 sages (Pancharshi, e.g., Bhargava Jamadagni or Garg), or 7 sages (Saptarshi, rare branches).',
  },
  {
    id: 'gq-6',
    category: 'Gotras & Pravaras',
    question: 'What is the Pravara of Bharadwaj Gotra?',
    answer:
      'Bharadwaj Gotra follows the Angirasa lineage and recites a Trirshi (3-sage) Pravara: Angirasa, Barhaspatya, and Bharadwaja.',
  },
  {
    id: 'gq-7',
    category: 'Gotras & Pravaras',
    question: 'What is the Pravara of Kashyap Gotra?',
    answer:
      'Kashyap Gotra commonly recites the Trirshi Pravara: Kashyapa, Avatsara, and Naidhruva (or Asita in certain branches).',
  },
  {
    id: 'gq-8',
    category: 'Gotras & Pravaras',
    question: 'Why are Jamadagni and Vatsa Gotras classified under the Bhrigu lineage?',
    answer:
      'Both descend from the ancient Bhrigu (Bhargava) Gana and share the celebrated 5-sage Pancharshi Pravara: Bhargava, Chyavana, Apnavana, Aurva, and Jamadagnya.',
  },
  {
    id: 'gq-9',
    category: 'Gotras & Pravaras',
    question: 'Which famous Vedic hymn is linked to the Vishwamitra / Kaushik Gotra?',
    answer:
      'Brahmarishi Vishwamitra (also known as Kaushika) is the traditional seer of Rigveda Mandala 3, which includes the sacred Gayatri Mantra. Its Trirshi Pravara is Vaishvamitra, Aghamarshana, and Kaushika.',
  },
  {
    id: 'gq-10',
    category: 'Gotras & Pravaras',
    question: 'What is the difference between Gotra and Shakha / Veda?',
    answer:
      'Gotra reflects ancestral lineage, whereas Veda (Rig, Yajur, Sama, or Atharva) and Shakha (recension) indicate which Vedic textual school a family traditionally studied and chanted.',
  },
  {
    id: 'gq-11',
    category: 'Gotras & Pravaras',
    question: 'What are Kalpa Sutras such as Ashvalayana, Apastamba, Baudhayana, and Katyayana?',
    answer:
      'Kalpa Sutras are ritual and domestic manuals paired with a family’s Veda. Rigvedis generally follow Ashvalayana or Shankhayana; Krishna Yajurvedis follow Apastamba or Baudhayana; Shukla Yajurvedis follow Katyayana; Samavedis follow Gobhila or Drahyayana.',
  },
  {
    id: 'gq-12',
    category: 'Gotras & Pravaras',
    question: 'Who was Sage Shandilya, founder of Shandilya Gotra?',
    answer:
      'Maharishi Shandilya is the classical philosopher credited with the Shandilya Bhakti Sutras and belongs to the Kashyapa group (Pravara: Kashyapa, Avatsara/Asita, Shandilya). It is widespread in Bengal, Mithila, Bihar, and UP.',
  },
  {
    id: 'gq-13',
    category: 'Gotras & Pravaras',
    question: 'Is Garg Gotra both a Vedic Rishi Gotra and an Agarwal Gotra?',
    answer:
      'Yes. In Vedic records, Gargya descends from Sage Garga under the Angirasa lineage (famous in early astronomy via Garga Samhita). Separately, Garg is also the first of Maharaja Agrasen’s 18 traditional Agarwal gotras.',
  },
  {
    id: 'gq-14',
    category: 'Gotras & Pravaras',
    question: 'How is Maharishi Parashara connected to Vasishtha Gotra?',
    answer:
      'Maharishi Parashara was the grandson of Maharishi Vasishtha and father of Veda Vyasa. Parashar / Parasharya Gotra therefore sits inside the Vasishtha Gana with Pravara: Vasishtha, Shaktya, Parasharya.',
  },
  {
    id: 'gq-15',
    category: 'Gotras & Pravaras',
    question: 'Which Gotra honors the Vedic seer who fostered Shakuntala?',
    answer:
      'Kanva (Kanwa) Gotra honors Maharishi Kanva, seer of Rigveda Mandala 8 and central sage in Kalidasa’s Abhijnanashakuntalam; it belongs to the Angirasa line.',
  },
  {
    id: 'gq-16',
    category: 'Gotras & Pravaras',
    question: 'Why does Agastya Gotra hold special importance in South India?',
    answer:
      'Maharishi Agastya is revered in both Rigvedic heritage and classical Tamil Sangam/Siddha traditions as a cultural bridge between North and South India, forming the eighth root line (Ashta Rishis).',
  },
  {
    id: 'gq-17',
    category: 'Gotras & Pravaras',
    question: 'What are Kaundinya and Harita Gotras known for?',
    answer:
      'Kaundinya (Vasishtha–Maitravaruna–Kaundinya) and Harita (Angirasa–Ambarisha–Yauvanashva) are two prominent classical gotras deeply preserved in Andhra Pradesh, Telangana, Tamil Nadu, Karnataka, and Maharashtra.',
  },
  {
    id: 'gq-18',
    category: 'Gotras & Pravaras',
    question: 'What does Mudgal / Maudgalya Gotra trace back to?',
    answer:
      'It traces to Rigvedic seer Mudgala (of the Angirasa–Bharmyashva line), linked to the Mudgala Purana and widely preserved across Maharashtra, Bengal, Odisha, and Karnataka.',
  },
  {
    id: 'gq-19',
    category: 'Gotras & Pravaras',
    question: 'Where does Sankritya / Sankriti Gotra appear most often?',
    answer:
      'Sankritya Gotra is prominent across eastern Uttar Pradesh, Bihar, and Bengal. Famous 20th-century polymath Rahula Sankrityayana adopted his surname directly from this gotra.',
  },
  {
    id: 'gq-20',
    category: 'Gotras & Pravaras',
    question: 'What is "Abhivadana" in traditional South & West Indian introductions?',
    answer:
      'Abhivadana is a formal spoken greeting to elders where an individual recites their Pravara Rishis, Gotra, Sutra, Veda Shakha, and personal name before seeking blessings.',
  },
  {
    id: 'gq-21',
    category: 'Gotras & Pravaras',
    question: 'What are the 5 Vishwakarma Gotras and where are they mentioned?',
    answer:
      'Mentioned in Taittiriya Samhita / Pancha Brahma traditions, they are Sanaga (via Manu), Sanatana (via Maya), Abhuvana (via Twashta), Pratna (via Shilpi), and Suparna (via Viswajna).',
  },
  {
    id: 'gq-22',
    category: 'Gotras & Pravaras',
    question: 'Why do some non-Brahmin communities also carry Vedic Rishi Gotras like Kashyap or Bharadwaj?',
    answer:
      'Because historical families often inherited the Gotra of their royal preceptor (Purohit / Acharya) — a practice explicitly explained in ancient Smriti commentaries.',
  },

  // -------------------------------------------------------------------------
  // 2. Casts & Lineages (24 items)
  // -------------------------------------------------------------------------
  {
    id: 'cl-1',
    category: 'Casts & Lineages',
    question: 'What is the fundamental difference between "Varna" and "Jati" (Caste)?',
    answer:
      'Varna is the classical four-fold philosophical classification found in ancient texts (Brahmin, Kshatriya, Vaishya, Shudra), whereas Jati refers to thousands of real, localized birth-communities across India shaped by region, dialect, craft, and kinship.',
  },
  {
    id: 'cl-2',
    category: 'Casts & Lineages',
    question: 'What are the Panch-Gauda and Panch-Dravida Brahmin divisions?',
    answer:
      'Historically, Brahmin communities are grouped geographically into five northern Panch-Gauda branches (Saraswat, Kanyakubja, Gaur, Maithil, Utkal) and five southern/western Panch-Dravida branches (Maharashtra, Tailanga, Dravida, Karnata, Gurjara).',
  },
  {
    id: 'cl-3',
    category: 'Casts & Lineages',
    question: 'How did Kashmiri Pandits preserve their distinctive surnames ("Krams")?',
    answer:
      'Over centuries in Kashmir, ancestral family traits, offices, or locales gave rise to Krams (like Kaul, Dhar, Raina, Razdan, Kak, Zutshi, Nehru) alongside their Vedic Gotras and reverence for Mata Kheer Bhawani.',
  },
  {
    id: 'cl-4',
    category: 'Casts & Lineages',
    question: 'What are the "36 Royal Clans" (Chattis Rajkula) of Rajputs?',
    answer:
      'Bardic chronicles (such as Col. James Tod’s compilation and earlier Rajasthani texts) classify historic Rajput ruling dynasties into 36 royal clans grouped across three main Vamshas: Suryavanshi, Chandravanshi, and Agnivanshi.',
  },
  {
    id: 'cl-5',
    category: 'Casts & Lineages',
    question: 'Which Rajput clans belong to Suryavanshi, Chandravanshi, and Agnivanshi?',
    answer:
      'Suryavanshi includes Sisodia, Rathore, Kachwaha, and Bundela; Chandravanshi includes Bhati, Jadeja, Tomar, and Chandela; Agnivanshi comprises the four Mount Abu fire-born clans: Chauhan, Parmar, Solanki, and Parihar.',
  },
  {
    id: 'cl-6',
    category: 'Casts & Lineages',
    question: 'What are the 12 traditional sub-castes of North Indian Kayasthas?',
    answer:
      'Chitraguptavanshi Kayasthas classify into 12 sub-castes: Srivastava, Saxena, Mathur, Bhatnagar, Nigam, Kulshreshtha, Ambashtha, Asthana, Suryadhwaj, Gaur, Karna, and Valmik — distinct from Bengali Kulin Kayasthas (Bose, Datta, Ghosh, Mitra).',
  },
  {
    id: 'cl-7',
    category: 'Casts & Lineages',
    question: 'What is a "Mool" in Bhumihar and Maithil lineages of Bihar and eastern UP?',
    answer:
      'Alongside Vedic Rishi Gotra, a "Mool" records the earliest ancestral village or estate origin (e.g., Kinwar, Donwar, Eksaria, Sakarwar), meticulously verified in Panji genealogies.',
  },
  {
    id: 'cl-8',
    category: 'Casts & Lineages',
    question: 'What do Dhai-Ghar, Char-Ghar, and Bunjahi mean in Khatri heritage?',
    answer:
      'They are historic Punjabi Khatri social groupings formed around medieval matrimonial circles in Punjab — Dhai-Ghar famously includes Kapoor, Khanna, Malhotra, and Seth, while Sikh Gurus came from Khatri clans (Bedi, Trehan, Bhalla, Sodhi).',
  },
  {
    id: 'cl-9',
    category: 'Casts & Lineages',
    question: 'How did the 18 Agarwal Gotras originate?',
    answer:
      'According to community tradition, Maharaja Agrasen established 18 state divisions at Agroha (Haryana) and conducted 18 Yagnas, founding 18 hereditary gotras including Garg, Goyal, Bansal, Kansal, Singhal, Mittal, Jindal, Tayal, Bindal, Airan, and others.',
  },
  {
    id: 'cl-10',
    category: 'Casts & Lineages',
    question: 'What are the 72 Khaps of the Maheshwari community?',
    answer:
      'Maheshwari tradition holds that 72 Kshatriya warrior lineages blessed on Mahesh Navami adopted commerce and gave rise to 72 founding Khaps/surnames (like Birla, Bajaj, Rathi, Somani, Sarda, Kabra, Daga), each linked to a Gotra and Kuldevi.',
  },
  {
    id: 'cl-11',
    category: 'Casts & Lineages',
    question: 'What is the origin of Oswal Jains and their 18 foundational gotras?',
    answer:
      'Oswals trace their origin to Osian (ancient Upkeshpur near Jodhpur), where Acharya Ratnaprabha Suri guided early residents into Jainism around goddess Sachiyay Mata, beginning with 18 foundational gotras before adding expanded clan surnames like Mehta, Bhandari, and Lodha.',
  },
  {
    id: 'cl-12',
    category: 'Casts & Lineages',
    question: 'What does "96 Kuli Maratha" (Shahannav Kuli) mean?',
    answer:
      'It denotes the 96 historic Maratha warrior-agrarian houses (such as Bhonsle, Jadhav, Shinde, Pawar, Gaekwad, More, Chavan, Angre) each holding a distinct Vansh, sacred emblem (Devak), and family deity (Kuldaivat).',
  },
  {
    id: 'cl-13',
    category: 'Casts & Lineages',
    question: 'How do Leva Patidars and Kadva Patidars of Gujarat differ in origin traditions?',
    answer:
      'Leva Patidars (centered heavily in Charotar/Kheda around Khodiyar Maa and cooperative villages) and Kadva Patidars (centered in North Gujarat around Maa Umiya of Unjha) preserve ancestry primarily via ancestral Gaam (villages) and Ekda circles.',
  },
  {
    id: 'cl-14',
    category: 'Casts & Lineages',
    question: 'What are Amil and Bhaibund within Sindhi heritage?',
    answer:
      'Before 1947 Partition, Amils were educated administrators and civil servants in Hyderabad/Shikarpur (e.g., Advani, Malkani), while Bhaibunds formed global merchant banking networks across continents under reverence for Jhulelal.',
  },
  {
    id: 'cl-15',
    category: 'Casts & Lineages',
    question: 'How did the Parsi Zoroastrian community settle in India?',
    answer:
      'Documented in the Qissa-i Sanjan, Zoroastrians migrated from Persia to Gujarat over a millennium ago, integrating peacefully ("like sugar in milk") while founding iconic trusts in Udvada, Navsari, Surat, and Mumbai.',
  },
  {
    id: 'cl-16',
    category: 'Casts & Lineages',
    question: 'How do Jat and Gujjar communities track Gotra?',
    answer:
      'In Jat and Gujjar societies across Punjab, Haryana, Rajasthan, and western UP, the surname itself (e.g., Sandhu, Gill, Dhillon, Malik, Hooda, Nagar, Kasana, Bhati) acts directly as the exogamous Gotra alongside ancestral Pind/Gaon records.',
  },
  {
    id: 'cl-17',
    category: 'Casts & Lineages',
    question: 'What does Yaduvanshi / Nandvanshi heritage mean in Yadav communities?',
    answer:
      'Yadav/Ahir communities across northern, central, and southern India preserve pastoral and martial traditions linking subdivisions (Yaduvanshi, Nandvanshi, Gwalvanshi) to ancient Chandravanshi Yadu heritage.',
  },
  {
    id: 'cl-18',
    category: 'Casts & Lineages',
    question: 'How are Kurmis in Uttar Pradesh/Bihar connected to Kudmi Mahatos in Jharkhand?',
    answer:
      'Both preserve deeply rooted cultivating identities; Awadhia and Ghamaila Kurmis span central-eastern Gangetic plains, while Kudmi Mahatos of Chota Nagpur maintain 81 traditional totemic clan lineages (Gusthis) and indigenous harvest festivals.',
  },
  {
    id: 'cl-19',
    category: 'Casts & Lineages',
    question: 'How did the Ramgarhia Sikh community earn its name and reputation?',
    answer:
      'Named after 18th-century Sikh confederacy leader Jassa Singh Ramgarhia, the community blended Punjab carpentry, masonry, and ironwork heritage into major railway, architectural, and industrial engineering worldwide.',
  },
  {
    id: 'cl-20',
    category: 'Casts & Lineages',
    question: 'Who are the Bengali Baidyas and why do many carry Dhanvantari Gotra?',
    answer:
      'Baidyas (common surnames Sen, Gupta, Sengupta, Dasgupta) are Bengal’s historical Ayurvedic physician and scholarly community; many trace gotras to Acharya Dhanvantari, Shandilya, Kashyapa, and Maudgalya.',
  },
  {
    id: 'cl-21',
    category: 'Casts & Lineages',
    question: 'What are the Karanas and Khandayats of Odisha?',
    answer:
      'Karanas (e.g., Patnaik, Mohanty) historically served as royal scribes and administrators (akin to Kayasthas), while Khandayats ("masters of the sword", e.g., Swain, Jena, Rout) served as Odisha’s traditional agrarian militia and landholders.',
  },
  {
    id: 'cl-22',
    category: 'Casts & Lineages',
    question: 'What distinguishes Ravidasia, Valmiki, and Phule-Ambedkar reform communities?',
    answer:
      'Across northern and western India, these communities draw deep dignity from Guru Ravidas’s egalitarian Bhakti poetry, Sage Valmiki heritage, the Phules’ educational movement, and Dr. B. R. Ambedkar’s constitutional mission.',
  },
  {
    id: 'cl-23',
    category: 'Casts & Lineages',
    question: 'How do Adivasi communities like Munda and Santhal organize ancestral clans?',
    answer:
      'Instead of Vedic gotras, Adivasis use totemic clans — such as Munda Kilis (Purty, Bhengra) and Santhal 12 Paris (Soren, Murmu, Marndi, Hansda, Tudu) — strictly prohibiting marriage within one’s own totem.',
  },
  {
    id: 'cl-24',
    category: 'Casts & Lineages',
    question: 'Who are Nattukottai Chettiars ("Nagarathars") and Tamil Nadars?',
    answer:
      'Nattukottai Chettiars built maritime banking networks across South & Southeast Asia anchored in 9 ancestral Kovils (temples), while Nadars of southern Tamil Nadu rose through commerce, Sivakasi industry, and K. Kamaraj’s educational reforms.',
  },

  // -------------------------------------------------------------------------
  // 3. Regional Customs (20 items)
  // -------------------------------------------------------------------------
  {
    id: 'rc-1',
    category: 'Regional Customs',
    question: 'What is "Intiperu" in Telugu (Andhra & Telangana) genealogy?',
    answer:
      'Intiperu means "house name" — printed before a person’s given name (e.g., Nara, Vallabhaneni, Yeduguri) — and is paired with Gotra (e.g., Harita, Kaundinya, Paidipala) to trace exact paternal ancestry.',
  },
  {
    id: 'rc-2',
    category: 'Regional Customs',
    question: 'What is "Kula-Deivam" or "Kootam" in Tamil family traditions?',
    answer:
      'In Tamil Nadu (among Vellalars, Kongu Gounders, Chettiars, Nadars, etc.), Kootam or Kovil indicates the ancestral temple-clan and Kula-Deivam is the hereditary family deity where elders gather at least once a year.',
  },
  {
    id: 'rc-3',
    category: 'Regional Customs',
    question: 'What was "Marumakkathayam" and "Tharavad" in Kerala Nair heritage?',
    answer:
      'Historically, Nairs practiced Marumakkathayam (matrilineal lineage), where ancestral property, surname-house (Tharavad), and family descent passed through the mother’s brother’s line.',
  },
  {
    id: 'rc-4',
    category: 'Regional Customs',
    question: 'Who are Kerala’s St. Thomas Syrian Christians (Nasranis) and how do they record roots?',
    answer:
      'Tracing faith to Apostle Thomas’s 1st-century CE arrival in Malabar, Nasrani families maintain rich parish church histories, ancestral Malabar house names, and oral chronicles blending Syriac liturgy with Kerala culture.',
  },
  {
    id: 'rc-5',
    category: 'Regional Customs',
    question: 'How do Lingayats and Vokkaligas in Karnataka preserve ancestral roots?',
    answer:
      'Karnataka families emphasize "Mane-Devaru" (ancestral household deity), "Halli" (origin village), and affiliation with historic Mathas (like Siddaganga or Suttur) alongside Vokkaliga or Veerashaiva clan lineages.',
  },
  {
    id: 'rc-6',
    category: 'Regional Customs',
    question: 'What is a "Devak" in Maratha genealogy?',
    answer:
      'A Devak is a sacred emblem, tree twig, or animal totem unique to each Maratha Kuli/clan (e.g., Panchpallavi, Suryaphul, Umbar). Two families sharing the exact same Devak traditionally do not intermarry.',
  },
  {
    id: 'rc-7',
    category: 'Regional Customs',
    question: 'How are matrilineal clans structured in Meghalaya’s Khasi & Garo traditions?',
    answer:
      'Among Khasis and Garos of Northeast India, lineage passes strictly through the mother via clan names called "Kur" (Khasi) or "Mahari/Chatchi" (Garo), with youngest daughters traditionally guarding ancestral family homes.',
  },
  {
    id: 'rc-8',
    category: 'Regional Customs',
    question: 'What are "Panji" manuscripts in Mithila (North Bihar)?',
    answer:
      'Compiled by professional Panjikars since the 14th century, Panjis are detailed palm-leaf and paper genealogical trees verifying Maithil and Karna Kayastha Mool and Gotra ties up to 7 generations.',
  },
  {
    id: 'rc-9',
    category: 'Regional Customs',
    question: 'What are the traditional "Panda Bahis" at Haridwar, Prayagraj, and Gaya?',
    answer:
      'For centuries, Hindu pilgrimage priests (Pandas / Tirtha Purohits) have recorded handwritten family registers ("Bahis") listing visitors’ ancestors, signatures, villages, castes, and gotras — an invaluable archival source.',
  },
  {
    id: 'rc-10',
    category: 'Regional Customs',
    question: 'Who are "Bhats" and "Charans" in Rajasthan and Gujarat?',
    answer:
      'Bhats, Raojis, and Charans are hereditary royal and village genealogist-poets who memorized and recorded multi-century clan lineages of Rajput, Patidar, and mercantile houses.',
  },
  {
    id: 'rc-11',
    category: 'Regional Customs',
    question: 'What does "Gaam" and "Ekda / Gol" mean in Gujarati Patidar marriage circles?',
    answer:
      'In central Gujarat (Charotar), groups of ancestral Patidar villages formed traditional associations ("Ekdas" like 6-Gaam, 12-Gaam, 27-Gaam) to preserve community history and mutual social support.',
  },
  {
    id: 'rc-12',
    category: 'Regional Customs',
    question: 'What are "Dadhiyal" and "Nanihal" in North Indian family trees?',
    answer:
      'Dadhiyal refers to one’s paternal grandparents’ home and relatives (Dada, Dadi, Tau, Chacha, Bua), while Nanihal refers to maternal grandparents’ side (Nana, Nani, Mama, Mami, Mausi).',
  },
  {
    id: 'rc-13',
    category: 'Regional Customs',
    question: 'Why do Punjabi families ask about ancestral "Pind" even three generations after 1947?',
    answer:
      'Following Partition migrations from Lahore, Multan, Lyallpur, Sialkot, and Rawalpindi, preserving the name of one’s ancestral Pind (village) or Tehsil became a primary cultural link to lost family history.',
  },
  {
    id: 'rc-14',
    category: 'Regional Customs',
    question: 'How does "Kulin" lineage differ in Bengal versus North India?',
    answer:
      'In Bengal (historically attributed to King Ballal Sena’s social reorganization), Kulin traditions grouped select Brahmin, Baidya, and Kayastha houses with specific "Gai" (village titles like Bandyopadhyay, Chattopadhyay) and Rishi Gotras.',
  },
  {
    id: 'rc-15',
    category: 'Regional Customs',
    question: 'What is "Kuldevi" vs "Kuldevta" vs "Ishta Devata"?',
    answer:
      'Kuldevi/Kuldevta is your ancestral clan protector deity linked to your paternal bloodline (often situated in an origin village/state), whereas Ishta Devata is a person’s chosen personal form of worship.',
  },
  {
    id: 'rc-16',
    category: 'Regional Customs',
    question: 'Why do many Goan and Konkani families carry both Portuguese and Sanskrit roots?',
    answer:
      'Across Konkan and Goa, Saraswat and Maratha communities preserve ancient Kuldevta temples (like Mangeshi, Shanta Durga) and Vedic Gotras alongside centuries-old coastal villages ("Vangods").',
  },
  {
    id: 'rc-17',
    category: 'Regional Customs',
    question: 'What is "Sankalpa" in a household Puja?',
    answer:
      'At the start of any Hindu ceremony, the Sankalpa states cosmic place (Jambudwipe Bharata-varshe), lunar time, one’s Gotra, and ancestors’ names so every ritual honors one’s exact roots.',
  },
  {
    id: 'rc-18',
    category: 'Regional Customs',
    question: 'Do Sikh communities recognize Gotra ("Got") in family history?',
    answer:
      'While Sikh theology rejects caste hierarchy completely ("Manas ki jaat sabhe ekai pehchanbo"), Punjabi Sikh families practically preserve their surname-clan ("Got", e.g., Sandhu, Gill, Bedi, Kalsi) for family history and exogamy.',
  },
  {
    id: 'rc-19',
    category: 'Regional Customs',
    question: 'Do Jain families also follow Gotra rules?',
    answer:
      'Yes — Agarwal, Oswal, Porwal, Shrimali, and Khandelwal Jain communities strictly preserve ancestral gotras (such as the 18 Oswal gotras or Agroha gotras) for family genealogy and marriage matching.',
  },
  {
    id: 'rc-20',
    category: 'Regional Customs',
    question: 'How do Muslim and Christian families in South Asia trace multi-generational roots?',
    answer:
      'Many preserve "Shajra-e-Nasab" (lineage scrolls), Nasrani Tharavad/Parish chronicles, ancestral Qasba/village names, and family biradari histories passing oral memory across generations.',
  },

  // -------------------------------------------------------------------------
  // 4. Marriage & Genealogy Rules (20 items)
  // -------------------------------------------------------------------------
  {
    id: 'mg-1',
    category: 'Marriage & Genealogy Rules',
    question: 'What is "Sagotra" marriage and why has it traditionally been avoided?',
    answer:
      'Sagotra means belonging to the exact same Gotra. Traditional Hindu customs treat people of the same Gotra as descendants of the same ancient Rishi (spiritual/ancestral siblings), hence avoiding Sagotra marriage.',
  },
  {
    id: 'mg-2',
    category: 'Marriage & Genealogy Rules',
    question: 'What does Indian law (Hindu Marriage Act, 1955) say about Gotra in marriage?',
    answer:
      'Under the Hindu Marriage Act, 1955, Sagotra marriages are 100% legal and valid in India (only close "Sapinda" blood degrees and prohibited close relations are restricted by statute).',
  },
  {
    id: 'mg-3',
    category: 'Marriage & Genealogy Rules',
    question: 'What is the "4-Gotra Exclusion" custom in North Indian villages?',
    answer:
      'Many North Indian rural and mercantile communities check 4 gotras before a match: the person’s own (paternal) Gotra, Mother’s Gotra, Dadi’s (paternal grandmother’s) maiden Gotra, and Nani’s (maternal grandmother’s) maiden Gotra.',
  },
  {
    id: 'mg-4',
    category: 'Marriage & Genealogy Rules',
    question: 'What is "Sapinda" relationship vs Gotra?',
    answer:
      'Gotra tracks patrilineal clan (which can stretch back thousands of years), while Sapinda legally counts direct shared biological ancestry within 5 generations on the father’s side and 3 generations on the mother’s side.',
  },
  {
    id: 'mg-5',
    category: 'Marriage & Genealogy Rules',
    question: 'What if two people share the same surname (like "Sharma" or "Patel") — do they have the same Gotra?',
    answer:
      'Not necessarily! Surnames like Sharma, Gupta, Rao, Patel, or Singh exist across dozens of different Gotras. You can only know Gotra compatibility by checking actual Gotra / Pravara / Kula records.',
  },
  {
    id: 'mg-6',
    category: 'Marriage & Genealogy Rules',
    question: 'Can two people with DIFFERENT surnames belong to the SAME Gotra?',
    answer:
      'Yes! For example, a Tiwari, a Kulkarni, and a Kapoor can all share Bharadwaj Gotra; or a Chatterjee and a Mishra can both be Shandilya Gotra.',
  },
  {
    id: 'mg-7',
    category: 'Marriage & Genealogy Rules',
    question: 'What happens to a woman’s Gotra after marriage in traditional customs?',
    answer:
      'Traditionally, during Kanyadaan/Saptapadi rituals a bride formally adopts her husband’s family Gotra for joint household ceremonies, though for genealogy and modern heritage tracking both her natal Gotra and married family are remembered.',
  },
  {
    id: 'mg-8',
    category: 'Marriage & Genealogy Rules',
    question: 'Does ProudLineage encourage recording both Maternal and Paternal Gotras?',
    answer:
      'Yes! Recording both Mother’s/Nani’s maiden Gotra and Father’s Gotra protects half of your family’s history from being forgotten across generations.',
  },
  {
    id: 'mg-9',
    category: 'Marriage & Genealogy Rules',
    question: 'Which Gotra should a family record if they have genuinely forgotten their Gotra?',
    answer:
      'By universal Smriti tradition, anyone whose ancestral Gotra was lost over wars or migrations adopts Kashyap Gotra (lineage of Sage Kashyapa), while keeping custom notes about their oldest known village.',
  },
  {
    id: 'mg-10',
    category: 'Marriage & Genealogy Rules',
    question: 'In adoption ("Dattaka"), does an adopted child take the adoptive family’s Gotra?',
    answer:
      'In classical Dharmashastra (Dattaka Vidhana), an adopted child enters the adoptive parent’s lineage/Gotra while modern best practice preserves both biological and legal/social parentage clearly in family trees.',
  },
  {
    id: 'mg-11',
    category: 'Marriage & Genealogy Rules',
    question: 'Why do South Indian traditions allow cross-cousin / maternal-uncle marriage when North India avoids it?',
    answer:
      'In many South Indian communities, cross-cousins (Mama’s or Bua’s children) belong to DIFFERENT paternal Gotras, so traditional Tamil/Telugu/Kannada customs permitted alliance between differing paternal Gotras while North India’s Sapinda rules prohibited them.',
  },
  {
    id: 'mg-12',
    category: 'Marriage & Genealogy Rules',
    question: 'Why is twin birth order important in Indian kinship naming?',
    answer:
      'In Hindi and most Indian languages, whether your father’s brother was born earlier ("Tau") or later ("Chacha") changes every title in the family — making exact twin birth-order metadata essential.',
  },
  {
    id: 'mg-13',
    category: 'Marriage & Genealogy Rules',
    question: 'How does inter-caste marriage affect Gotra in modern Indian families?',
    answer:
      'Children inherit the father’s surname/patrilineal history (or chosen heritage) while proudly documenting both parents’ regional cultures, languages, and maternal roots inside ProudLineage.',
  },
  {
    id: 'mg-14',
    category: 'Marriage & Genealogy Rules',
    question: 'What is "Gotra-Bheda" (Gotra divergence) among Kshatriya vs Brahmin families?',
    answer:
      'Even when a Kshatriya or Vaishya house shares a Vedic Gotra via its ancient Purohit, its real exogamic identity relies on its Kul/Khap/Vamsha (e.g., Sisodia, Garg, Mittal, Sandhu).',
  },
  {
    id: 'mg-15',
    category: 'Marriage & Genealogy Rules',
    question: 'How can NRIs discover their grandparents’ lost Gotra or ancestral village?',
    answer:
      'Check family wedding invitation cards ("Kankotri" / "Lagan Patrika"), elders’ Sankalpa audio recordings, Haridwar/Prayagraj Panda Bahi records, or land mutation papers from the origin district.',
  },
  {
    id: 'mg-16',
    category: 'Marriage & Genealogy Rules',
    question: 'What is a "Kankotri" or "Patrika" in family genealogy?',
    answer:
      'Indian wedding invitations traditionally print 3–4 generations of ancestors, their origin towns/pinds, Kuldevi names, and Gotras — making old wedding cards priceless genealogy archives!',
  },
  {
    id: 'mg-17',
    category: 'Marriage & Genealogy Rules',
    question: 'Why does ProudLineage distinguish biological parentage from legal/adoptive parentage?',
    answer:
      'Separating biological and social/adoptive graphs (GEDCOM 7.0 standard) preserves medical/genetic lineage AND emotional family bonds accurately without conflict.',
  },
  {
    id: 'mg-18',
    category: 'Marriage & Genealogy Rules',
    question: 'Can cousins on the Dadhiyal and Nanihal sides marry?',
    answer:
      'In North Indian Hindu/Sikh/Jain traditions, first and second cousins from either paternal or maternal branches are strictly treated as brothers and sisters ("Bhai-Behen").',
  },
  {
    id: 'mg-19',
    category: 'Marriage & Genealogy Rules',
    question: 'What is "Pravara-Bheda" in Sankalpa matching?',
    answer:
      'If two families have different Gotra names (say Jamadagni and Vatsa) that share the exact same 5-Rishi Pravara (Bhargava, Chyavana, Apnavana, Aurva, Jamadagnya), orthodox rules treat them as sharing the same root Rishis.',
  },
  {
    id: 'mg-20',
    category: 'Marriage & Genealogy Rules',
    question: 'How should families document uncertain dates like grandparents’ birth years?',
    answer:
      'Use approximate qualifiers ("ABT 1932", "BEF 1947") anchored to events grandparents remember (like Partition, independence, or a sibling’s wedding) — never guess exact dates.',
  },

  // -------------------------------------------------------------------------
  // 5. History & Luminaries (20 items)
  // -------------------------------------------------------------------------
  {
    id: 'hl-1',
    category: 'History & Luminaries',
    question: 'Who was Maharaja Agrasen and what was his "Ek Eent, Ek Rupaiya" system?',
    answer:
      'Legendary founder of Agroha, Maharaja Agrasen welcomed newcomers by having every existing household donate 1 brick (to build a home) and 1 coin (for capital) — an early model of mutual cooperative economics.',
  },
  {
    id: 'hl-2',
    category: 'History & Luminaries',
    question: 'What made Maharishi Bharadwaja famous beyond being a Vedic Rishi?',
    answer:
      'In early Ayurvedic texts (Charaka Samhita), Bharadwaja is honored as the sage who brought medical knowledge from celestial lore to earth near Prayagraj, founding a renowned gurukula.',
  },
  {
    id: 'hl-3',
    category: 'History & Luminaries',
    question: 'Which social reformer authored "Gulamgiri" and launched India’s early girls’ school with his wife?',
    answer:
      'Jyotirao Phule and Savitribai Phule (from Maharashtra’s Mali community) opened India’s first indigenous school for girls in Pune in 1848 and pioneered Satyashodhak social reform.',
  },
  {
    id: 'hl-4',
    category: 'History & Luminaries',
    question: 'Which freedom fighter belonged to a Bhumihar family and founded the All India Kisan Sabha?',
    answer:
      'Swami Sahajanand Saraswati championed Indian farmers across Bihar and nationwide, while HSRA revolutionaries Yogendra Shukla and Baikunth Shukla came from the same region.',
  },
  {
    id: 'hl-5',
    category: 'History & Luminaries',
    question: 'Who built the Anubhava Mantapa ("Hall of Spiritual Experience") in 12th-century Karnataka?',
    answer:
      'Basaveshwara (Basavanna) created the Anubhava Mantapa in Basavakalyan, uniting saints like Akka Mahadevi and Allama Prabhu across castes under "Kayakave Kailasa" (Work is Worship).',
  },
  {
    id: 'hl-6',
    category: 'History & Luminaries',
    question: 'Who coined "One Caste, One Religion, One God for Humankind" in Kerala?',
    answer:
      'Philosopher and reformer Sree Narayana Guru (1856–1928) transformed Kerala’s social landscape, inspiring contemporaries like poet Mahakavi Kumaran Asan and Dr. Palpu.',
  },
  {
    id: 'hl-7',
    category: 'History & Luminaries',
    question: 'Which teenage Sindhi freedom fighter became a martyr during the 1942 Quit India Movement?',
    answer:
      'Shaheed Hemu Kalani (1923–1943), barely 19 years old, sacrificed his life in Sukkur (Sindh) rather than betray his fellow revolutionaries.',
  },
  {
    id: 'hl-8',
    category: 'History & Luminaries',
    question: 'Which 19th-century queen of Karnataka fought British annexation 33 years before 1857?',
    answer:
      'Rani Kittur Chennamma (of the Lingayat royal house of Kittur) defeated British East India Company forces in 1824 in defiance of the Doctrine of Lapse.',
  },
  {
    id: 'hl-9',
    category: 'History & Luminaries',
    question: 'Which scientist won Asia’s first Nobel Prize in Science (Physics, 1930)?',
    answer:
      'Sir C. V. Raman (born in Tiruchirappalli into a Tamil Iyer family) discovered the Raman Effect on light scattering, celebrated every February 28 as India’s National Science Day.',
  },
  {
    id: 'hl-10',
    category: 'History & Luminaries',
    question: 'Whose birthday is celebrated across India as National Engineers’ Day (September 15)?',
    answer:
      'Bharat Ratna Sir M. Visvesvaraya (1861–1962), visionary civil engineer from Muddenahalli, Karnataka who engineered automatic floodgates and industrial infrastructure.',
  },
  {
    id: 'hl-11',
    category: 'History & Luminaries',
    question: 'Whose birthday is celebrated as National Doctors’ Day (July 1) in India?',
    answer:
      'Dr. Bidhan Chandra Roy (1882–1962), eminent Bengali Baidya physician, freedom leader, and Chief Minister of West Bengal who founded multiple hospitals and planned cities.',
  },
  {
    id: 'hl-12',
    category: 'History & Luminaries',
    question: 'Which 20th-century tribal leader’s birth anniversary (November 15) is Janjatiya Gaurav Divas?',
    answer:
      'Bhagwan Birsa Munda (1875–1900) of Jharkhand’s Munda community, who led the heroic Ulgulan uprising protecting indigenous forest and land rights.',
  },
  {
    id: 'hl-13',
    category: 'History & Luminaries',
    question: 'Who is known as the "Grand Old Man of India" from the Parsi community?',
    answer:
      'Dadabhai Naoroji (1825–1917), scholar, co-founder of the Indian National Congress, and the first Asian elected to the British Parliament, who authored "Poverty and Un-British Rule in India".',
  },
  {
    id: 'hl-14',
    category: 'History & Luminaries',
    question: 'Who founded the Indian Space Research and Atomic programs alongside Tata philanthropy?',
    answer:
      'Homi J. Bhabha pioneered India’s atomic energy establishment and Tata Institute of Fundamental Research (TIFR), building on Jamsetji Tata’s vision for IISc Bengaluru.',
  },
  {
    id: 'hl-15',
    category: 'History & Luminaries',
    question: 'Which Tamil Nadu Chief Minister from the Nadar community pioneered free school Mid-Day Meals?',
    answer:
      'Bharat Ratna K. Kamaraj (1903–1975) dramatically expanded rural schools and free mid-day meals across Tamil Nadu, transforming generations of literacy.',
  },
  {
    id: 'hl-16',
    category: 'History & Luminaries',
    question: 'Who led Meerut’s uprising on May 10, 1857 in local historical accounts?',
    answer:
      'Dhan Singh Kotwal (Dhan Singh Gurjar), the Kotwal of Meerut, played a pivotal leadership role during the historic outbreak of the 1857 Independence struggle.',
  },
  {
    id: 'hl-17',
    category: 'History & Luminaries',
    question: 'Which Kayastha scholar-patriot became Swami Vivekananda before his 1893 Chicago address?',
    answer:
      'Narendranath Datta (born into a scholarly Bengali Kayastha family in Kolkata) became Swami Vivekananda, sharing Vedanta globally while Netaji Subhas Chandra Bose and Lal Bahadur Shastri also hailed from Kayastha lineages.',
  },
  {
    id: 'hl-18',
    category: 'History & Luminaries',
    question: 'Who integrated 560+ princely states into the modern Republic of India?',
    answer:
      'Sardar Vallabhbhai Patel ("Iron Man of India", born in Nadiad into a Leva Patidar family) led the Bardoli Satyagraha and unified India peacefully after 1947.',
  },
  {
    id: 'hl-19',
    category: 'History & Luminaries',
    question: 'Who led India’s 1946–1950 Constituent Assembly Drafting Committee?',
    answer:
      'Dr. B. R. Ambedkar (born in Mhow in a Mahar family) combined Columbia & LSE economics/law training to draft the Constitution of India and conceptualize the Reserve Bank of India.',
  },
  {
    id: 'hl-20',
    category: 'History & Luminaries',
    question: 'Why does ProudLineage highlight luminaries from every Cast & Gotra without hierarchy?',
    answer:
      'Every community across India has contributed scientists, sages, farmers, artists, and freedom fighters. Knowing your roots celebrates shared heritage while respecting every neighbor’s lineage equally.',
  },
];
