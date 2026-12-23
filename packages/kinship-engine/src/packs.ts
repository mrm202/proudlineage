import type { TerminologyPackId } from '@proudlineage/contracts';

export interface KinshipRuleEntry {
  key: string;
  titleLatin: string;
  titleNative: string;
  titleEnglish: string;
  alternateLatin?: string;
  explanation: string;
}

export interface TerminologyPack {
  id: TerminologyPackId;
  label: string;
  regionNote: string;
  rules: Record<string, KinshipRuleEntry>;
}

const NORTH_HINDI_RULES: Record<string, KinshipRuleEntry> = {
  SELF: { key: 'SELF', titleLatin: 'Self (Aap)', titleNative: 'स्वयं', titleEnglish: 'Self', explanation: 'Selected reference person (Ego).' },
  FATHER: { key: 'FATHER', titleLatin: 'Pita / Papa', titleNative: 'पिता / पापा', titleEnglish: 'Father', explanation: 'Father' },
  MOTHER: { key: 'MOTHER', titleLatin: 'Maa / Mataji', titleNative: 'माँ / माताजी', titleEnglish: 'Mother', explanation: 'Mother' },
  SON: { key: 'SON', titleLatin: 'Beta', titleNative: 'बेटा', titleEnglish: 'Son', explanation: 'Son' },
  DAUGHTER: { key: 'DAUGHTER', titleLatin: 'Beti', titleNative: 'बेटी', titleEnglish: 'Daughter', explanation: 'Daughter' },
  HUSBAND: { key: 'HUSBAND', titleLatin: 'Pati', titleNative: 'पति', titleEnglish: 'Husband', explanation: 'Husband' },
  WIFE: { key: 'WIFE', titleLatin: 'Patni', titleNative: 'पत्नी', titleEnglish: 'Wife', explanation: 'Wife' },
  PARTNER: { key: 'PARTNER', titleLatin: 'Jeevansathi', titleNative: 'जीवनसाथी', titleEnglish: 'Partner', explanation: 'Life Partner' },
  ELDER_BROTHER: { key: 'ELDER_BROTHER', titleLatin: 'Bade Bhai / Bhaiya', titleNative: 'बड़े भाई / भैया', titleEnglish: 'Elder Brother', explanation: 'Older brother' },
  YOUNGER_BROTHER: { key: 'YOUNGER_BROTHER', titleLatin: 'Chhote Bhai', titleNative: 'छोटे भाई', titleEnglish: 'Younger Brother', explanation: 'Younger brother' },
  BROTHER_UNKNOWN_AGE: { key: 'BROTHER_UNKNOWN_AGE', titleLatin: 'Bhai (Elder/Younger)', titleNative: 'भाई', titleEnglish: 'Brother', explanation: 'Sibling seniority not yet specified' },
  ELDER_SISTER: { key: 'ELDER_SISTER', titleLatin: 'Didi / Badi Behan', titleNative: 'दीदी / बड़ी बहन', titleEnglish: 'Elder Sister', explanation: 'Older sister' },
  YOUNGER_SISTER: { key: 'YOUNGER_SISTER', titleLatin: 'Chhoti Behan', titleNative: 'छोटी बहन', titleEnglish: 'Younger Sister', explanation: 'Younger sister' },
  SISTER_UNKNOWN_AGE: { key: 'SISTER_UNKNOWN_AGE', titleLatin: 'Behan (Elder/Younger)', titleNative: 'बहन', titleEnglish: 'Sister', explanation: 'Sibling seniority not yet specified' },

  // Paternal Grandparents & Uncles/Aunts
  PATERNAL_GRANDFATHER: { key: 'PATERNAL_GRANDFATHER', titleLatin: 'Dada', titleNative: 'दादा', titleEnglish: 'Paternal Grandfather', explanation: "Father's father" },
  PATERNAL_GRANDMOTHER: { key: 'PATERNAL_GRANDMOTHER', titleLatin: 'Dadi', titleNative: 'दादी', titleEnglish: 'Paternal Grandmother', explanation: "Father's mother" },
  MATERNAL_GRANDFATHER: { key: 'MATERNAL_GRANDFATHER', titleLatin: 'Nana', titleNative: 'नाना', titleEnglish: 'Maternal Grandfather', explanation: "Mother's father" },
  MATERNAL_GRANDMOTHER: { key: 'MATERNAL_GRANDMOTHER', titleLatin: 'Nani', titleNative: 'नानी', titleEnglish: 'Maternal Grandmother', explanation: "Mother's mother" },

  PATERNAL_ELDER_UNCLE: { key: 'PATERNAL_ELDER_UNCLE', titleLatin: 'Tau', titleNative: 'ताऊ', titleEnglish: "Father's Elder Brother", alternateLatin: 'Bade Papa', explanation: "Father's older brother" },
  PATERNAL_ELDER_AUNT_WIFE: { key: 'PATERNAL_ELDER_AUNT_WIFE', titleLatin: 'Tai', titleNative: 'ताई', titleEnglish: "Father's Elder Brother's Wife", alternateLatin: 'Badi Maa', explanation: "Father's elder brother's wife" },
  PATERNAL_YOUNGER_UNCLE: { key: 'PATERNAL_YOUNGER_UNCLE', titleLatin: 'Chacha', titleNative: 'चाचा', titleEnglish: "Father's Younger Brother", explanation: "Father's younger brother" },
  PATERNAL_YOUNGER_AUNT_WIFE: { key: 'PATERNAL_YOUNGER_AUNT_WIFE', titleLatin: 'Chachi', titleNative: 'चाची', titleEnglish: "Father's Younger Brother's Wife", explanation: "Father's younger brother's wife" },
  PATERNAL_UNCLE_UNKNOWN_AGE: { key: 'PATERNAL_UNCLE_UNKNOWN_AGE', titleLatin: 'Tau or Chacha', titleNative: 'ताऊ या चाचा', titleEnglish: "Father's Brother", explanation: "Father's brother (relative seniority needed)" },
  PATERNAL_UNCLE_WIFE_UNKNOWN_AGE: { key: 'PATERNAL_UNCLE_WIFE_UNKNOWN_AGE', titleLatin: 'Tai or Chachi', titleNative: 'ताई या चाची', titleEnglish: "Father's Brother's Wife", explanation: "Father's brother's wife (relative seniority needed)" },
  PATERNAL_AUNT: { key: 'PATERNAL_AUNT', titleLatin: 'Bua', titleNative: 'बुआ', titleEnglish: "Father's Sister", explanation: "Father's sister" },
  PATERNAL_AUNT_HUSBAND: { key: 'PATERNAL_AUNT_HUSBAND', titleLatin: 'Fufa / Phupha', titleNative: 'फूफा', titleEnglish: "Father's Sister's Husband", explanation: "Father's sister's husband" },

  // Maternal Uncles & Aunts
  MATERNAL_UNCLE: { key: 'MATERNAL_UNCLE', titleLatin: 'Mama', titleNative: 'मामा', titleEnglish: "Mother's Brother", explanation: "Mother's brother" },
  MATERNAL_UNCLE_WIFE: { key: 'MATERNAL_UNCLE_WIFE', titleLatin: 'Mami', titleNative: 'मामी', titleEnglish: "Mother's Brother's Wife", explanation: "Mother's brother's wife" },
  MATERNAL_AUNT: { key: 'MATERNAL_AUNT', titleLatin: 'Mausi', titleNative: 'मौसी', titleEnglish: "Mother's Sister", explanation: "Mother's sister" },
  MATERNAL_AUNT_HUSBAND: { key: 'MATERNAL_AUNT_HUSBAND', titleLatin: 'Mausa', titleNative: 'मौसा', titleEnglish: "Mother's Sister's Husband", explanation: "Mother's sister's husband" },

  // Sibling Spouses & In-Laws (with Jeth / Devar / Nanad / Sala / Sali)
  ELDER_BROTHER_WIFE: { key: 'ELDER_BROTHER_WIFE', titleLatin: 'Bhabhi', titleNative: 'भाभी', titleEnglish: "Brother's Wife", explanation: "Elder brother's wife" },
  YOUNGER_BROTHER_WIFE: { key: 'YOUNGER_BROTHER_WIFE', titleLatin: 'Chhoti Bahu / Bhavaj', titleNative: 'छोटी बहू / भावज', titleEnglish: "Younger Brother's Wife", explanation: "Younger brother's wife" },
  SISTER_HUSBAND: { key: 'SISTER_HUSBAND', titleLatin: 'Jija / Behnoi', titleNative: 'जीजा / बहनोई', titleEnglish: "Sister's Husband", explanation: "Sister's husband" },
  HUSBAND_ELDER_BROTHER: { key: 'HUSBAND_ELDER_BROTHER', titleLatin: 'Jeth', titleNative: 'जेठ', titleEnglish: "Husband's Elder Brother", explanation: "Husband's older brother" },
  HUSBAND_ELDER_BROTHER_WIFE: { key: 'HUSBAND_ELDER_BROTHER_WIFE', titleLatin: 'Jethani', titleNative: 'जेठानी', titleEnglish: "Husband's Elder Brother's Wife", explanation: "Husband's older brother's wife" },
  HUSBAND_YOUNGER_BROTHER: { key: 'HUSBAND_YOUNGER_BROTHER', titleLatin: 'Devar', titleNative: 'देवर', titleEnglish: "Husband's Younger Brother", explanation: "Husband's younger brother" },
  HUSBAND_YOUNGER_BROTHER_WIFE: { key: 'HUSBAND_YOUNGER_BROTHER_WIFE', titleLatin: 'Devrani', titleNative: 'देवरानी', titleEnglish: "Husband's Younger Brother's Wife", explanation: "Husband's younger brother's wife" },
  HUSBAND_BROTHER_UNKNOWN_AGE: { key: 'HUSBAND_BROTHER_UNKNOWN_AGE', titleLatin: 'Jeth or Devar', titleNative: 'जेठ या देवर', titleEnglish: "Husband's Brother", explanation: "Husband's brother (relative seniority needed)" },
  HUSBAND_SISTER: { key: 'HUSBAND_SISTER', titleLatin: 'Nanad', titleNative: 'ननद', titleEnglish: "Husband's Sister", explanation: "Husband's sister" },
  WIFE_BROTHER: { key: 'WIFE_BROTHER', titleLatin: 'Sala', titleNative: 'साला', titleEnglish: "Wife's Brother", explanation: "Wife's brother" },
  WIFE_SISTER: { key: 'WIFE_SISTER', titleLatin: 'Sali', titleNative: 'साली', titleEnglish: "Wife's Sister", explanation: "Wife's sister" },
  SON_WIFE: { key: 'SON_WIFE', titleLatin: 'Bahu / Putra-Vadhu', titleNative: 'बहू / पुत्रवधू', titleEnglish: 'Daughter-in-law', explanation: "Son's wife" },
  DAUGHTER_HUSBAND: { key: 'DAUGHTER_HUSBAND', titleLatin: 'Damad', titleNative: 'दामाद', titleEnglish: 'Son-in-law', explanation: "Daughter's husband" },
  SPOUSE_FATHER: { key: 'SPOUSE_FATHER', titleLatin: 'Sasur', titleNative: 'ससुर', titleEnglish: 'Father-in-law', explanation: "Spouse's father" },
  SPOUSE_MOTHER: { key: 'SPOUSE_MOTHER', titleLatin: 'Saas', titleNative: 'सास', titleEnglish: 'Mother-in-law', explanation: "Spouse's mother" },

  // Cousins & Nieces/Nephews & Grandchildren
  PATERNAL_COUSIN_BROTHER: { key: 'PATERNAL_COUSIN_BROTHER', titleLatin: 'Chachera / Tahera Bhai', titleNative: 'चचेरा / तहेरा भाई', titleEnglish: 'Paternal Cousin (Male)', explanation: "Father's brother's son" },
  PATERNAL_COUSIN_SISTER: { key: 'PATERNAL_COUSIN_SISTER', titleLatin: 'Chacheri / Taheri Behan', titleNative: 'चचेरी / तहेरी बहन', titleEnglish: 'Paternal Cousin (Female)', explanation: "Father's brother's daughter" },
  PATERNAL_AUNT_COUSIN_BROTHER: { key: 'PATERNAL_AUNT_COUSIN_BROTHER', titleLatin: 'Fufera Bhai', titleNative: 'फुफेरा भाई', titleEnglish: 'Paternal Cousin (Male)', explanation: "Father's sister's son" },
  PATERNAL_AUNT_COUSIN_SISTER: { key: 'PATERNAL_AUNT_COUSIN_SISTER', titleLatin: 'Fuferi Behan', titleNative: 'फुफेरी बहन', titleEnglish: 'Paternal Cousin (Female)', explanation: "Father's sister's daughter" },
  MATERNAL_UNCLE_COUSIN_BROTHER: { key: 'MATERNAL_UNCLE_COUSIN_BROTHER', titleLatin: 'Mamera Bhai', titleNative: 'ममेरा भाई', titleEnglish: 'Maternal Cousin (Male)', explanation: "Mother's brother's son" },
  MATERNAL_UNCLE_COUSIN_SISTER: { key: 'MATERNAL_UNCLE_COUSIN_SISTER', titleLatin: 'Mameri Behan', titleNative: 'ममेरी बहन', titleEnglish: 'Maternal Cousin (Female)', explanation: "Mother's brother's daughter" },
  MATERNAL_AUNT_COUSIN_BROTHER: { key: 'MATERNAL_AUNT_COUSIN_BROTHER', titleLatin: 'Mausera Bhai', titleNative: 'मौसेरा भाई', titleEnglish: 'Maternal Cousin (Male)', explanation: "Mother's sister's son" },
  MATERNAL_AUNT_COUSIN_SISTER: { key: 'MATERNAL_AUNT_COUSIN_SISTER', titleLatin: 'Mauseri Behan', titleNative: 'मौसेरी बहन', titleEnglish: 'Maternal Cousin (Female)', explanation: "Mother's sister's daughter" },

  BROTHER_SON: { key: 'BROTHER_SON', titleLatin: 'Bhatija', titleNative: 'भतीजा', titleEnglish: "Brother's Son", explanation: "Brother's son" },
  BROTHER_DAUGHTER: { key: 'BROTHER_DAUGHTER', titleLatin: 'Bhatiji', titleNative: 'भतीजी', titleEnglish: "Brother's Daughter", explanation: "Brother's daughter" },
  SISTER_SON: { key: 'SISTER_SON', titleLatin: 'Bhanja', titleNative: 'भांजा', titleEnglish: "Sister's Son", explanation: "Sister's son" },
  SISTER_DAUGHTER: { key: 'SISTER_DAUGHTER', titleLatin: 'Bhanji', titleNative: 'भांजी', titleEnglish: "Sister's Daughter", explanation: "Sister's daughter" },

  SON_SON: { key: 'SON_SON', titleLatin: 'Pota', titleNative: 'पोता', titleEnglish: 'Grandson (Paternal)', explanation: "Son's son" },
  SON_DAUGHTER: { key: 'SON_DAUGHTER', titleLatin: 'Poti', titleNative: 'पोती', titleEnglish: 'Granddaughter (Paternal)', explanation: "Son's daughter" },
  DAUGHTER_SON: { key: 'DAUGHTER_SON', titleLatin: 'Nati / Dohta', titleNative: 'नाती / दोहता', titleEnglish: 'Grandson (Maternal)', explanation: "Daughter's son" },
  DAUGHTER_DAUGHTER: { key: 'DAUGHTER_DAUGHTER', titleLatin: 'Natini / Dohti', titleNative: 'नातिन / दोहती', titleEnglish: 'Granddaughter (Maternal)', explanation: "Daughter's daughter" },
};

const BIHARI_PACK_OVERRIDES: Partial<Record<string, Partial<KinshipRuleEntry>>> = {
  PATERNAL_ELDER_UNCLE: { titleLatin: 'Bade Papa / Tau', titleNative: 'बड़े पापा / ताऊ' },
  PATERNAL_ELDER_AUNT_WIFE: { titleLatin: 'Badi Maa / Tai', titleNative: 'बड़ी माँ / ताई' },
  PATERNAL_YOUNGER_UNCLE: { titleLatin: 'Chacha / Kaka', titleNative: 'चाचा / काका' },
  PATERNAL_YOUNGER_AUNT_WIFE: { titleLatin: 'Chachi / Kaki', titleNative: 'चाची / काकी' },
  ELDER_BROTHER_WIFE: { titleLatin: 'Bhauji / Bhabhi', titleNative: 'भौजी / भाभी' },
  PATERNAL_GRANDFATHER: { titleLatin: 'Baba / Dada', titleNative: 'बाबा / दादा' },
};

const ENGLISH_IN_OVERRIDES: Partial<Record<string, Partial<KinshipRuleEntry>>> = {
  PATERNAL_ELDER_UNCLE: { titleLatin: "Father's Elder Brother (Tau)", titleNative: 'Paternal Elder Uncle' },
  PATERNAL_ELDER_AUNT_WIFE: { titleLatin: "Father's Elder Brother's Wife (Tai)", titleNative: 'Paternal Elder Aunt' },
  PATERNAL_YOUNGER_UNCLE: { titleLatin: "Father's Younger Brother (Chacha)", titleNative: 'Paternal Younger Uncle' },
  PATERNAL_YOUNGER_AUNT_WIFE: { titleLatin: "Father's Younger Brother's Wife (Chachi)", titleNative: 'Paternal Younger Aunt' },
  PATERNAL_AUNT: { titleLatin: "Father's Sister (Bua)", titleNative: 'Paternal Aunt' },
  MATERNAL_UNCLE: { titleLatin: "Mother's Brother (Mama)", titleNative: 'Maternal Uncle' },
  MATERNAL_AUNT: { titleLatin: "Mother's Sister (Mausi)", titleNative: 'Maternal Aunt' },
};

const MARATHI_OVERRIDES: Partial<Record<string, Partial<KinshipRuleEntry>>> = {
  FATHER: { titleLatin: 'Baba / Vadil', titleNative: 'बाबा / वडील' },
  MOTHER: { titleLatin: 'Aai', titleNative: 'आई' },
  PATERNAL_GRANDFATHER: { titleLatin: 'Ajoba (Paternal)', titleNative: 'आजोबा' },
  PATERNAL_GRANDMOTHER: { titleLatin: 'Aaji (Paternal)', titleNative: 'आजी' },
  PATERNAL_ELDER_UNCLE: { titleLatin: 'Mothe Kaka', titleNative: 'मोठे काका' },
  PATERNAL_ELDER_AUNT_WIFE: { titleLatin: 'Mothya Kaku', titleNative: 'मोठ्या काकू' },
  PATERNAL_YOUNGER_UNCLE: { titleLatin: 'Kaka', titleNative: 'काका' },
  PATERNAL_YOUNGER_AUNT_WIFE: { titleLatin: 'Kaku', titleNative: 'काकू' },
  PATERNAL_AUNT: { titleLatin: 'Atya', titleNative: 'आत्या' },
  MATERNAL_AUNT: { titleLatin: 'Mavshi', titleNative: 'मावशी' },
};

const GUJARATI_OVERRIDES: Partial<Record<string, Partial<KinshipRuleEntry>>> = {
  FATHER: { titleLatin: 'Pappa / Bapuji', titleNative: 'પપ્પા / બાપુજી' },
  MOTHER: { titleLatin: 'Mummy / Ba', titleNative: 'મમ્મી / બા' },
  PATERNAL_ELDER_UNCLE: { titleLatin: 'Mota Kaka', titleNative: 'મોટા કાકા' },
  PATERNAL_YOUNGER_UNCLE: { titleLatin: 'Kaka', titleNative: 'કાકા' },
  PATERNAL_AUNT: { titleLatin: 'Foi', titleNative: 'ફોઈ' },
  MATERNAL_AUNT: { titleLatin: 'Masi', titleNative: 'માસી' },
};

const TAMIL_OVERRIDES: Partial<Record<string, Partial<KinshipRuleEntry>>> = {
  FATHER: { titleLatin: 'Appa', titleNative: 'அப்பா' },
  MOTHER: { titleLatin: 'Amma', titleNative: 'அம்மா' },
  PATERNAL_ELDER_UNCLE: { titleLatin: 'Periyappa', titleNative: 'பெரியப்பா' },
  PATERNAL_ELDER_AUNT_WIFE: { titleLatin: 'Periyamma', titleNative: 'பெரியம்மா' },
  PATERNAL_YOUNGER_UNCLE: { titleLatin: 'Chithappa', titleNative: 'சித்தப்பா' },
  PATERNAL_YOUNGER_AUNT_WIFE: { titleLatin: 'Chithi', titleNative: 'சித்தி' },
  PATERNAL_AUNT: { titleLatin: 'Athai', titleNative: 'அத்தை' },
  MATERNAL_UNCLE: { titleLatin: 'Mama', titleNative: 'மாமா' },
};

const PUNJABI_OVERRIDES: Partial<Record<string, Partial<KinshipRuleEntry>>> = {
  FATHER: { titleLatin: 'Pita Ji / Daddy', titleNative: 'ਪਿਤਾ ਜੀ' },
  MOTHER: { titleLatin: 'Mata Ji / Bebe', titleNative: 'ਮਾਤਾ ਜੀ / ਬੇਬੇ' },
  PATERNAL_ELDER_UNCLE: { titleLatin: 'Taya Ji', titleNative: 'ਤਾਇਆ ਜੀ' },
  PATERNAL_ELDER_AUNT_WIFE: { titleLatin: 'Tai Ji', titleNative: 'ਤਾਈ ਜੀ' },
  PATERNAL_YOUNGER_UNCLE: { titleLatin: 'Chacha Ji', titleNative: 'ਚਾਚਾ ਜੀ' },
  PATERNAL_AUNT: { titleLatin: 'Bhua Ji', titleNative: 'ਭੂਆ ਜੀ' },
};

function mergePack(
  id: TerminologyPackId,
  label: string,
  regionNote: string,
  overrides?: Partial<Record<string, Partial<KinshipRuleEntry>>>,
): TerminologyPack {
  const rules: Record<string, KinshipRuleEntry> = {};
  for (const [k, base] of Object.entries(NORTH_HINDI_RULES)) {
    const ov = overrides?.[k];
    rules[k] = ov ? { ...base, ...ov } : { ...base };
  }
  return { id, label, regionNote, rules };
}

export const TERMINOLOGY_PACKS: Record<TerminologyPackId, TerminologyPack> = {
  'hi-IN-north': mergePack('hi-IN-north', 'Hindi (North India Standard)', 'Default Phase 1 pack: Tau/Chacha, Dada/Nana, Bua/Mausi, Jeth/Devar'),
  'hi-IN-bihari': mergePack('hi-IN-bihari', 'Hindi / Bhojpuri / Maithili', 'Regional variant: Bade Papa, Kaka/Kaki, Bhauji, Baba', BIHARI_PACK_OVERRIDES),
  'en-IN': mergePack('en-IN', 'Indian English + Bilingual Hints', 'Descriptive English + Romanized Indic terms', ENGLISH_IN_OVERRIDES),
  'mr-IN': mergePack('mr-IN', 'Marathi (Phase 4 Preview Pack)', 'Kaka/Kaku, Atya, Mavshi, Ajoba/Aaji', MARATHI_OVERRIDES),
  'gu-IN': mergePack('gu-IN', 'Gujarati (Phase 4 Preview Pack)', 'Mota Kaka, Foi, Masi', GUJARATI_OVERRIDES),
  'ta-IN': mergePack('ta-IN', 'Tamil (Phase 4 Preview Pack)', 'Periyappa, Chithappa, Athai, Mama', TAMIL_OVERRIDES),
  'pa-IN': mergePack('pa-IN', 'Punjabi (Phase 4 Preview Pack)', 'Taya Ji, Chacha Ji, Bhua Ji', PUNJABI_OVERRIDES),
};
