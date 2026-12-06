import { DestinationInfo, ExternalLink, InfoCard, PhraseItem } from './types';

interface CountryDefaults {
  localLanguageCode: string;
  localLanguageName: string;
  localCurrency: string;
  emergencyNumbers: { police: string; ambulance: string; fire: string; general?: string };
  starterPhrases: Omit<PhraseItem, 'id'>[];
  taxiPrefixLocal: string;
  regionalAllergyHints?: Record<string, { local: string[]; english: string[] }>;
}

const COUNTRY_DEFAULTS: Record<string, CountryDefaults> = {
  KR: {
    localLanguageCode: 'ko-KR',
    localLanguageName: 'Korean',
    localCurrency: 'KRW',
    emergencyNumbers: { police: '112', ambulance: '119', fire: '119', general: '1330 (Tourist Helpline)' },
    taxiPrefixLocal: '기사님, 아래 주소로 가주세요:',
    starterPhrases: [
      { local: '안녕하세요', romanization: 'Annyeong-haseyo', pronunciation: 'ahn-nyung ha-say-yo', english: 'Hello / Hi', category: 'Basics' },
      { local: '감사합니다', romanization: 'Gamsahamnida', pronunciation: 'gahm-sah-hahm-nee-dah', english: 'Thank you', category: 'Basics' },
      { local: '이거 주세요', romanization: 'Igeo juseyo', pronunciation: 'ee-guh joo-say-yo', english: 'This one, please', category: 'Food' },
      { local: '얼마예요?', romanization: 'Eolmayeyo?', pronunciation: 'uhl-mah-yay-yo', english: 'How much is it?', category: 'Shopping' },
      { local: '화장실 어디예요?', romanization: 'Hwajangsil eodiyeyo?', pronunciation: 'hwa-jahng-shil uh-dee-yay-yo', english: 'Where is the bathroom?', category: 'Essential' },
      { local: '카드 되나요?', romanization: 'Kadeu doenayo?', pronunciation: 'kah-deu dway-nah-yo', english: 'Do you take card?', category: 'Shopping' },
      { local: '계산해 주세요', romanization: 'Gyesanhae juseyo', pronunciation: 'gyeh-sahn-hay joo-say-yo', english: 'Check / bill please', category: 'Food' },
    ],
    regionalAllergyHints: {
      crustacean: {
        local: [
          '새우 및 게: 모든 종류의 새우, 게, 랍스터',
          '새우젓: 김치, 찌개, 국밥, 양념장에 자주 들어가는 발효 새우젓',
          '육수 및 분말: 국물 조리에 사용된 말린 새우·게 육수 또는 조미료',
        ],
        english: [
          'Shrimp, prawns, crab, and lobster in any form.',
          'Fermented shrimp paste (Saeu-jeot): often hidden in kimchi, stews, and dipping sauces.',
          'Broths & powders: dried shrimp/crab bases used in soups and noodles.',
        ],
      },
    },
  },
  JP: {
    localLanguageCode: 'ja-JP',
    localLanguageName: 'Japanese',
    localCurrency: 'JPY',
    emergencyNumbers: { police: '110', ambulance: '119', fire: '119', general: '050-3816-2787 (JNTO 24h)' },
    taxiPrefixLocal: '運転手さん、こちらの住所までお願いします：',
    starterPhrases: [
      { local: 'すみません', romanization: 'Sumimasen', pronunciation: 'soo-mee-mah-sen', english: 'Excuse me / Sorry', category: 'Basics' },
      { local: 'ありがとうございます', romanization: 'Arigatou gozaimasu', pronunciation: 'ah-ree-gah-toh go-zah-ee-mahss', english: 'Thank you very much', category: 'Basics' },
      { local: 'これをください', romanization: 'Kore o kudasai', pronunciation: 'ko-reh oh koo-dah-sigh', english: 'This one, please', category: 'Food' },
      { local: 'お会計お願いします', romanization: 'Okaikei onegaishimasu', pronunciation: 'oh-kigh-kay oh-neh-guy-shee-mahss', english: 'Bill / check please', category: 'Food' },
      { local: 'トイレはどこですか？', romanization: 'Toire wa doko desu ka?', pronunciation: 'toy-reh wah doh-ko dess-kah', english: 'Where is the restroom?', category: 'Essential' },
      { local: 'カードは使えますか？', romanization: 'Kaado wa tsukaemasu ka?', pronunciation: 'kah-doh wah tsoo-kigh-mahss-kah', english: 'Can I pay by card?', category: 'Shopping' },
      { local: 'いくらですか？', romanization: 'Ikura desu ka?', pronunciation: 'ee-koo-rah dess-kah', english: 'How much is it?', category: 'Shopping' },
    ],
    regionalAllergyHints: {
      crustacean: {
        local: [
          'えび・かに：すべてのエビ、カニ、ロブスター',
          '出汁・エキス：ラーメン、味噌汁、たこ焼き、お好み焼きのエビ出汁・干しエビ',
          '揚げ油の共有：エビフライや天ぷらと同じ油での調理',
        ],
        english: [
          'Shrimp, prawns, crab, and lobster in any form.',
          'Broths & dried shrimp (Sakura ebi): hidden in ramen broth, okonomiyaki, and seasonings.',
          'Shared fryers used for tempura or ebi-fry.',
        ],
      },
    },
  },
  PT: {
    localLanguageCode: 'pt-PT',
    localLanguageName: 'Portuguese',
    localCurrency: 'EUR',
    emergencyNumbers: { police: '112', ambulance: '112', fire: '112' },
    taxiPrefixLocal: 'Por favor, leve-me a esta morada:',
    starterPhrases: [
      { local: 'Olá, bom dia', romanization: 'Olá, bom dia', pronunciation: 'oh-lah, bohm dee-ah', english: 'Hello, good morning', category: 'Basics' },
      { local: 'Obrigado / Obrigada', romanization: 'Obrigado', pronunciation: 'oh-bree-gah-doo', english: 'Thank you', category: 'Basics' },
      { local: 'A conta, por favor', romanization: 'A conta, por favor', pronunciation: 'ah kohn-tah poor fah-vor', english: 'The bill, please', category: 'Food' },
      { local: 'Onde fica a casa de banho?', romanization: 'Onde fica a casa de banho?', pronunciation: 'ohn-deh fee-kah ah kah-zah deh bah-nyoo', english: 'Where is the bathroom?', category: 'Essential' },
      { local: 'Posso pagar com cartão?', romanization: 'Posso pagar com cartão?', pronunciation: 'poh-soo pah-gar kohm kar-towng', english: 'Can I pay by card?', category: 'Shopping' },
      { local: 'Quanto custa?', romanization: 'Quanto custa?', pronunciation: 'kwahn-too koosh-tah', english: 'How much is it?', category: 'Shopping' },
    ],
  },
  ES: {
    localLanguageCode: 'es-ES',
    localLanguageName: 'Spanish',
    localCurrency: 'EUR',
    emergencyNumbers: { police: '112', ambulance: '112', fire: '112' },
    taxiPrefixLocal: 'Por favor, lléveme a esta dirección:',
    starterPhrases: [
      { local: 'Hola, buenos días', romanization: 'Hola, buenos días', pronunciation: 'oh-lah bweh-nohs dee-ahs', english: 'Hello, good morning', category: 'Basics' },
      { local: 'Muchas gracias', romanization: 'Muchas gracias', pronunciation: 'moo-chahs grah-syahs', english: 'Thank you very much', category: 'Basics' },
      { local: 'La cuenta, por favor', romanization: 'La cuenta, por favor', pronunciation: 'lah kwehn-tah por fah-vor', english: 'The bill, please', category: 'Food' },
      { local: '¿Dónde está el baño?', romanization: '¿Dónde está el baño?', pronunciation: 'dohn-deh ehs-tah ehl bah-nyoh', english: 'Where is the bathroom?', category: 'Essential' },
      { local: '¿Puedo pagar con tarjeta?', romanization: '¿Puedo pagar con tarjeta?', pronunciation: 'pweh-doh pah-gar kohn tar-heh-tah', english: 'Can I pay by card?', category: 'Shopping' },
    ],
  },
  FR: {
    localLanguageCode: 'fr-FR',
    localLanguageName: 'French',
    localCurrency: 'EUR',
    emergencyNumbers: { police: '17', ambulance: '15', fire: '18', general: '112' },
    taxiPrefixLocal: 'Bonjour, pourriez-vous m’emmener à cette adresse :',
    starterPhrases: [
      { local: 'Bonjour', romanization: 'Bonjour', pronunciation: 'bohn-zhoor', english: 'Hello / Good day', category: 'Basics' },
      { local: 'Merci beaucoup', romanization: 'Merci beaucoup', pronunciation: 'mehr-see boh-koo', english: 'Thank you very much', category: 'Basics' },
      { local: 'L’addition, s’il vous plaît', romanization: "L'addition, s'il vous plaît", pronunciation: 'lah-dee-syohn seel voo play', english: 'The bill, please', category: 'Food' },
      { local: 'Où sont les toilettes ?', romanization: 'Où sont les toilettes ?', pronunciation: 'oo sohn lay twah-leht', english: 'Where is the restroom?', category: 'Essential' },
      { local: 'Je peux payer par carte ?', romanization: 'Je peux payer par carte ?', pronunciation: 'zhuh puh pay-yay par kart', english: 'Can I pay by card?', category: 'Shopping' },
    ],
  },
  IT: {
    localLanguageCode: 'it-IT',
    localLanguageName: 'Italian',
    localCurrency: 'EUR',
    emergencyNumbers: { police: '112', ambulance: '118', fire: '115', general: '112' },
    taxiPrefixLocal: 'Per favore, può portarmi a questo indirizzo:',
    starterPhrases: [
      { local: 'Buongiorno / Ciao', romanization: 'Buongiorno', pronunciation: 'bwohn-jor-noh', english: 'Good morning / Hi', category: 'Basics' },
      { local: 'Grazie mille', romanization: 'Grazie mille', pronunciation: 'graht-syeh mee-leh', english: 'Thank you very much', category: 'Basics' },
      { local: 'Il conto, per favore', romanization: 'Il conto, per favore', pronunciation: 'eel kohn-toh pehr fah-voh-reh', english: 'The bill, please', category: 'Food' },
      { local: 'Dov’è il bagno?', romanization: "Dov'è il bagno?", pronunciation: 'doh-veh eel bah-nyoh', english: 'Where is the bathroom?', category: 'Essential' },
      { local: 'Posso pagare con carta?', romanization: 'Posso pagare con carta?', pronunciation: 'poh-soh pah-gah-reh kohn kar-tah', english: 'Can I pay by card?', category: 'Shopping' },
    ],
  },
  TH: {
    localLanguageCode: 'th-TH',
    localLanguageName: 'Thai',
    localCurrency: 'THB',
    emergencyNumbers: { police: '191', ambulance: '1669', fire: '199', general: '1155 (Tourist Police)' },
    taxiPrefixLocal: 'กรุณาไปส่งที่อยู่นี้ครับ/ค่ะ:',
    starterPhrases: [
      { local: 'สวัสดีครับ / ค่ะ', romanization: 'Sawasdee khrap / kha', pronunciation: 'sah-wah-dee krahp / kah', english: 'Hello', category: 'Basics' },
      { local: 'ขอบคุณครับ / ค่ะ', romanization: 'Khop khun khrap / kha', pronunciation: 'kop-koon krahp / kah', english: 'Thank you', category: 'Basics' },
      { local: 'เท่าไหร่ครับ / คะ', romanization: 'Thao rai?', pronunciation: 'tow-rye', english: 'How much is it?', category: 'Shopping' },
      { local: 'ห้องน้ำอยู่ที่ไหน', romanization: 'Hong nam yu thi nai?', pronunciation: 'hong-nahm yoo tee-nigh', english: 'Where is the bathroom?', category: 'Essential' },
      { local: 'ไม่เผ็ด', romanization: 'Mai phet', pronunciation: 'my pet', english: 'Not spicy, please', category: 'Food' },
      { local: 'เก็บเงินด้วย', romanization: 'Kep ngoen duai', pronunciation: 'gep ngern doo-ay', english: 'Check / bill please', category: 'Food' },
    ],
  },
  VN: {
    localLanguageCode: 'vi-VN',
    localLanguageName: 'Vietnamese',
    localCurrency: 'VND',
    emergencyNumbers: { police: '113', ambulance: '115', fire: '114' },
    taxiPrefixLocal: 'Làm ơn chở tôi đến địa chỉ này:',
    starterPhrases: [
      { local: 'Xin chào', romanization: 'Xin chào', pronunciation: 'seen chow', english: 'Hello', category: 'Basics' },
      { local: 'Cảm ơn', romanization: 'Cảm ơn', pronunciation: 'gahm uhn', english: 'Thank you', category: 'Basics' },
      { local: 'Bao nhiêu tiền?', romanization: 'Bao nhiêu tiền?', pronunciation: 'bow nyew tee-en', english: 'How much is it?', category: 'Shopping' },
      { local: 'Tính tiền giúp tôi', romanization: 'Tính tiền giúp tôi', pronunciation: 'ting tee-en zoop toy', english: 'Bill please', category: 'Food' },
      { local: 'Nhà vệ sinh ở đâu?', romanization: 'Nhà vệ sinh ở đâu?', pronunciation: 'nyah veh sing uh dow', english: 'Where is the restroom?', category: 'Essential' },
    ],
  },
  ID: {
    localLanguageCode: 'id-ID',
    localLanguageName: 'Indonesian',
    localCurrency: 'IDR',
    emergencyNumbers: { police: '110', ambulance: '118', fire: '113', general: '112' },
    taxiPrefixLocal: 'Tolong antar saya ke alamat ini:',
    starterPhrases: [
      { local: 'Halo / Selamat pagi', romanization: 'Selamat pagi', pronunciation: 'seh-lah-maht pah-gee', english: 'Hello / Good morning', category: 'Basics' },
      { local: 'Terima kasih', romanization: 'Terima kasih', pronunciation: 'teh-ree-mah kah-see', english: 'Thank you', category: 'Basics' },
      { local: 'Berapa harganya?', romanization: 'Berapa harganya?', pronunciation: 'beh-rah-pah har-gah-nyah', english: 'How much is it?', category: 'Shopping' },
      { local: 'Di mana toilet?', romanization: 'Di mana toilet?', pronunciation: 'dee mah-nah toy-let', english: 'Where is the toilet?', category: 'Essential' },
      { local: 'Minta bonnya', romanization: 'Minta bonnya', pronunciation: 'meen-tah bon-nyah', english: 'Check / bill please', category: 'Food' },
    ],
  },
  DE: {
    localLanguageCode: 'de-DE',
    localLanguageName: 'German',
    localCurrency: 'EUR',
    emergencyNumbers: { police: '110', ambulance: '112', fire: '112' },
    taxiPrefixLocal: 'Bitte bringen Sie mich zu dieser Adresse:',
    starterPhrases: [
      { local: 'Hallo / Guten Tag', romanization: 'Guten Tag', pronunciation: 'goo-ten tahk', english: 'Hello / Good day', category: 'Basics' },
      { local: 'Vielen Dank', romanization: 'Vielen Dank', pronunciation: 'fee-len dahnk', english: 'Thank you very much', category: 'Basics' },
      { local: 'Die Rechnung, bitte', romanization: 'Die Rechnung, bitte', pronunciation: 'dee rekh-noong bit-teh', english: 'The bill, please', category: 'Food' },
      { local: 'Wo ist die Toilette?', romanization: 'Wo ist die Toilette?', pronunciation: 'voh ist dee toy-let-teh', english: 'Where is the toilet?', category: 'Essential' },
    ],
  },
  MX: {
    localLanguageCode: 'es-MX',
    localLanguageName: 'Spanish',
    localCurrency: 'MXN',
    emergencyNumbers: { police: '911', ambulance: '911', fire: '911' },
    taxiPrefixLocal: 'Por favor, lléveme a esta dirección:',
    starterPhrases: [
      { local: 'Hola, buenos días', romanization: 'Hola', pronunciation: 'oh-lah', english: 'Hello', category: 'Basics' },
      { local: 'Muchas gracias', romanization: 'Muchas gracias', pronunciation: 'moo-chahs grah-syahs', english: 'Thank you', category: 'Basics' },
      { local: 'La cuenta, por favor', romanization: 'La cuenta, por favor', pronunciation: 'lah kwehn-tah por fah-vor', english: 'The bill, please', category: 'Food' },
      { local: '¿Dónde está el baño?', romanization: '¿Dónde está el baño?', pronunciation: 'dohn-deh ehs-tah ehl bah-nyoh', english: 'Where is the bathroom?', category: 'Essential' },
    ],
  },
  CN: {
    localLanguageCode: 'zh-CN',
    localLanguageName: 'Mandarin Chinese',
    localCurrency: 'CNY',
    emergencyNumbers: { police: '110', ambulance: '120', fire: '119' },
    taxiPrefixLocal: '师傅，请带我去这个地址：',
    starterPhrases: [
      { local: '你好', romanization: 'Nǐ hǎo', pronunciation: 'nee how', english: 'Hello', category: 'Basics' },
      { local: '谢谢', romanization: 'Xièxie', pronunciation: 'shyeh-shyeh', english: 'Thank you', category: 'Basics' },
      { local: '多少钱？', romanization: 'Duōshao qián?', pronunciation: 'dwoh-shaow chyen', english: 'How much is it?', category: 'Shopping' },
      { local: '洗手间在哪里？', romanization: 'Xǐshǒujiān zài nǎlǐ?', pronunciation: 'shee-show-jyen zigh nah-lee', english: 'Where is the restroom?', category: 'Essential' },
      { local: '买单', romanization: 'Mǎidān', pronunciation: 'my-dahn', english: 'Check / bill please', category: 'Food' },
    ],
  },
  TW: {
    localLanguageCode: 'zh-TW',
    localLanguageName: 'Mandarin Chinese',
    localCurrency: 'TWD',
    emergencyNumbers: { police: '110', ambulance: '119', fire: '119' },
    taxiPrefixLocal: '司機您好，請載我到這個地址：',
    starterPhrases: [
      { local: '你好', romanization: 'Nǐ hǎo', pronunciation: 'nee how', english: 'Hello', category: 'Basics' },
      { local: '謝謝', romanization: 'Xièxie', pronunciation: 'shyeh-shyeh', english: 'Thank you', category: 'Basics' },
      { local: '多少錢？', romanization: 'Duōshao qián?', pronunciation: 'dwoh-shaow chyen', english: 'How much is it?', category: 'Shopping' },
      { local: '廁所在哪裡？', romanization: 'Cèsuǒ zài nǎlǐ?', pronunciation: 'tsuh-swoh zigh nah-lee', english: 'Where is the restroom?', category: 'Essential' },
    ],
  },
  GB: {
    localLanguageCode: 'en-GB',
    localLanguageName: 'English',
    localCurrency: 'GBP',
    emergencyNumbers: { police: '999', ambulance: '999', fire: '999', general: '112' },
    taxiPrefixLocal: 'Please take me to:',
    starterPhrases: [],
  },
  US: {
    localLanguageCode: 'en-US',
    localLanguageName: 'English',
    localCurrency: 'USD',
    emergencyNumbers: { police: '911', ambulance: '911', fire: '911' },
    taxiPrefixLocal: 'Please take me to:',
    starterPhrases: [],
  },
  AU: {
    localLanguageCode: 'en-AU',
    localLanguageName: 'English',
    localCurrency: 'AUD',
    emergencyNumbers: { police: '000', ambulance: '000', fire: '000' },
    taxiPrefixLocal: 'Please take me to:',
    starterPhrases: [],
  },
  NZ: {
    localLanguageCode: 'en-NZ',
    localLanguageName: 'English',
    localCurrency: 'NZD',
    emergencyNumbers: { police: '111', ambulance: '111', fire: '111' },
    taxiPrefixLocal: 'Please take me to:',
    starterPhrases: [],
  },
  CA: {
    localLanguageCode: 'en-CA',
    localLanguageName: 'English',
    localCurrency: 'CAD',
    emergencyNumbers: { police: '911', ambulance: '911', fire: '911' },
    taxiPrefixLocal: 'Please take me to:',
    starterPhrases: [],
  },
  SG: {
    localLanguageCode: 'en-SG',
    localLanguageName: 'English',
    localCurrency: 'SGD',
    emergencyNumbers: { police: '999', ambulance: '995', fire: '995' },
    taxiPrefixLocal: 'Please take me to:',
    starterPhrases: [],
  },
  FJ: {
    localLanguageCode: 'en-FJ',
    localLanguageName: 'English / Fijian',
    localCurrency: 'FJD',
    emergencyNumbers: { police: '917', ambulance: '911', fire: '910' },
    taxiPrefixLocal: 'Bula! Please take me to:',
    starterPhrases: [
      { local: 'Bula!', romanization: 'Bula', pronunciation: 'mboo-lah', english: 'Hello / Welcome', category: 'Basics' },
      { local: 'Vinaka vakalevu', romanization: 'Vinaka vakalevu', pronunciation: 'vee-nah-kah vah-kah-leh-voo', english: 'Thank you very much', category: 'Basics' },
      { local: 'Yadra', romanization: 'Yadra', pronunciation: 'yahn-drah', english: 'Good morning', category: 'Basics' },
      { local: 'Moce', romanization: 'Moce', pronunciation: 'moh-they', english: 'Goodbye', category: 'Basics' },
      { local: 'Tulou', romanization: 'Tulou', pronunciation: 'too-low', english: 'Excuse me', category: 'Essential' },
    ],
  },
};

/**
 * Comprehensive ISO-3166 alpha-2 country -> ISO-4217 currency code lookup
 * so every destination worldwide resolves its true local currency.
 */
const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  // Oceania & Pacific
  AU: 'AUD', NZ: 'NZD', FJ: 'FJD', VU: 'VUV', WS: 'WST', TO: 'TOP',
  PG: 'PGK', PF: 'XPF', NC: 'XPF', WF: 'XPF', CK: 'NZD', NU: 'NZD',
  SB: 'SBD', KI: 'AUD', NR: 'AUD', TV: 'AUD',
  // East & Southeast Asia
  JP: 'JPY', KR: 'KRW', CN: 'CNY', TW: 'TWD', HK: 'HKD', MO: 'MOP',
  SG: 'SGD', TH: 'THB', VN: 'VND', ID: 'IDR', MY: 'MYR', PH: 'PHP',
  KH: 'KHR', LA: 'LAK', MM: 'MMK', BN: 'BND', MN: 'MNT',
  // South & Central Asia
  IN: 'INR', LK: 'LKR', MV: 'MVR', NP: 'NPR', PK: 'PKR', BD: 'BDT',
  BT: 'BTN', KZ: 'KZT', UZ: 'UZS', GE: 'GEL', AM: 'AMD', AZ: 'AZN',
  // Europe (Eurozone)
  AT: 'EUR', BE: 'EUR', CY: 'EUR', DE: 'EUR', EE: 'EUR', ES: 'EUR',
  FI: 'EUR', FR: 'EUR', GR: 'EUR', HR: 'EUR', IE: 'EUR', IT: 'EUR',
  LT: 'EUR', LU: 'EUR', LV: 'EUR', MT: 'EUR', NL: 'EUR', PT: 'EUR',
  SI: 'EUR', SK: 'EUR', MC: 'EUR', SM: 'EUR', VA: 'EUR', AD: 'EUR',
  ME: 'EUR', XK: 'EUR',
  // Europe (Non-Euro)
  GB: 'GBP', CH: 'CHF', LI: 'CHF', NO: 'NOK', SE: 'SEK', DK: 'DKK',
  IS: 'ISK', PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', BG: 'BGN',
  RS: 'RSD', BA: 'BAM', AL: 'ALL', MK: 'MKD', UA: 'UAH', MD: 'MDL',
  TR: 'TRY',
  // Americas
  US: 'USD', CA: 'CAD', MX: 'MXN', BR: 'BRL', AR: 'ARS', CL: 'CLP',
  CO: 'COP', PE: 'PEN', UY: 'UYU', PY: 'PYG', BO: 'BOB', EC: 'USD',
  CR: 'CRC', PA: 'USD', GT: 'GTQ', BZ: 'BZD', HN: 'HNL', NI: 'NIO',
  SV: 'USD', JM: 'JMD', DO: 'DOP', BS: 'BSD', BB: 'BBD', TT: 'TTD',
  AW: 'AWG', CW: 'ANG', KY: 'KYD', BM: 'BMD', PR: 'USD',
  // Middle East & Africa
  AE: 'AED', SA: 'SAR', QA: 'QAR', OM: 'OMR', KW: 'KWD', BH: 'BHD',
  JO: 'JOD', IL: 'ILS', EG: 'EGP', MA: 'MAD', TN: 'TND', ZA: 'ZAR',
  KE: 'KES', TZ: 'TZS', UG: 'UGX', RW: 'RWF', ET: 'ETB', GH: 'GHS',
  NG: 'NGN', NA: 'NAD', BW: 'BWP', MU: 'MUR', SC: 'SCR', MZ: 'MZN',
  SN: 'XOF', CI: 'XOF',
};

export function getCurrencyForCountry(countryCode: string): string | null {
  const code = (countryCode || '').toUpperCase();
  if (COUNTRY_DEFAULTS[code]?.localCurrency) return COUNTRY_DEFAULTS[code].localCurrency;
  return COUNTRY_CURRENCY_MAP[code] || null;
}

export function getCountryDefaults(countryCode: string): CountryDefaults {
  const code = (countryCode || '').toUpperCase();
  if (COUNTRY_DEFAULTS[code]) return COUNTRY_DEFAULTS[code];

  const mappedCurrency = COUNTRY_CURRENCY_MAP[code] || 'USD';
  return {
    localLanguageCode: 'en-US',
    localLanguageName: 'Local Language',
    localCurrency: mappedCurrency,
    emergencyNumbers: { police: '112', ambulance: '112', fire: '112' },
    taxiPrefixLocal: 'Please take me to this address:',
    starterPhrases: [
      { local: 'Hello', romanization: '', pronunciation: '', english: 'Hello', category: 'Basics' },
      { local: 'Thank you', romanization: '', pronunciation: '', english: 'Thank you', category: 'Basics' },
      { local: 'Where is the bathroom?', romanization: '', pronunciation: '', english: 'Where is the bathroom?', category: 'Essential' },
      { local: 'How much is this?', romanization: '', pronunciation: '', english: 'How much is this?', category: 'Shopping' },
    ],
  };
}

/**
 * Generates destination-aware map navigation links (e.g. Naver in Korea, Amap in China, Google & Apple everywhere).
 */
export function buildMapLinks(
  query: string,
  countryCode: string,
  lat?: number,
  lng?: number
): ExternalLink[] {
  const encoded = encodeURIComponent(query);
  const code = (countryCode || '').toUpperCase();
  const links: ExternalLink[] = [];

  if (lat !== undefined && lng !== undefined) {
    links.push({
      label: 'Google Maps',
      url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query}`)}&center=${lat},${lng}`,
    });
  } else {
    links.push({
      label: 'Google Maps',
      url: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
    });
  }

  if (code === 'KR') {
    links.push({
      label: 'Naver Map',
      url: `https://map.naver.com/p/search/${encoded}`,
    });
  } else if (code === 'CN') {
    links.push({
      label: 'Amap',
      url: `https://ditu.amap.com/search?query=${encoded}`,
    });
  } else {
    links.push({
      label: 'Apple Maps',
      url:
        lat !== undefined && lng !== undefined
          ? `https://maps.apple.com/?ll=${lat},${lng}&q=${encoded}`
          : `https://maps.apple.com/?q=${encoded}`,
    });
  }

  return links;
}

export function buildEmergencyCard(destination: DestinationInfo): InfoCard {
  const nums = destination.emergencyNumbers;
  const lines = [
    `Police: ${nums.police}`,
    `Ambulance: ${nums.ambulance}`,
    `Fire: ${nums.fire}`,
    ...(nums.general ? [`Helpline: ${nums.general}`] : []),
  ];
  return {
    id: 'card-emergency',
    type: 'emergency',
    title: 'Emergency Numbers',
    subtitle: `${destination.city}, ${destination.country}`,
    icon: '🆘',
    accent: 'blue',
    pinnedToHome: false,
    localLanguageLabel: 'LOCAL CONTACTS',
    localHeadline: `${destination.country.toUpperCase()} EMERGENCY`,
    localBody: lines.join('\n'),
    englishBody: 'Save your travel insurance policy number and embassy contact in Edit Mode so they are available offline.',
  };
}

export function buildTaxiCard(
  stayName: string,
  address: string,
  destination: DestinationInfo,
  localAddress?: string
): InfoCard {
  const defaults = getCountryDefaults(destination.countryCode);
  return {
    id: 'card-taxi',
    type: 'taxi',
    title: 'Taxi to Stay',
    subtitle: stayName || 'Driver Card',
    icon: '🚕',
    accent: 'lime',
    pinnedToHome: true,
    localLanguageLabel: `${destination.localLanguageName.toUpperCase()} • SHOW DRIVER`,
    localHeadline: defaults.taxiPrefixLocal,
    localBody: localAddress || address,
    englishHeadline: 'ENGLISH REFERENCE',
    englishBody: `Please drive to: ${address}${stayName ? ` (${stayName})` : ''}`,
  };
}

export function buildFallbackAllergyCard(
  allergen: string,
  destination: DestinationInfo
): InfoCard {
  const defaults = getCountryDefaults(destination.countryCode);
  const key = allergen.toLowerCase();
  const isCrustacean =
    key.includes('shrimp') ||
    key.includes('prawn') ||
    key.includes('crab') ||
    key.includes('shellfish') ||
    key.includes('crustacean');

  const regionalHint = isCrustacean ? defaults.regionalAllergyHints?.crustacean : undefined;

  return {
    id: `card-allergy-${Date.now().toString(36)}`,
    type: 'allergy',
    title: `${allergen} Allergy`,
    subtitle: 'Chef & Server Alert',
    icon: '⚠️',
    accent: 'pink',
    pinnedToHome: true,
    localLanguageLabel: destination.localLanguageName.toUpperCase(),
    localHeadline: `SEVERE ALLERGY: ${allergen.toUpperCase()}`,
    localBody: `I have a severe food allergy to ${allergen}. I cannot eat any food containing even trace amounts, broths, sauces, or cross-contamination from ${allergen}.`,
    localBullets: regionalHint?.local,
    englishHeadline: `FOOD ALLERGY WARNING: ${allergen.toUpperCase()}`,
    englishBody: `I have a severe allergy to ${allergen}. Please confirm this dish, its broth, sauces, and cooking utensils are completely free of ${allergen}. If unsure, please recommend a safe alternative.`,
    englishBullets: regionalHint?.english,
    disclaimer:
      'For life-threatening allergies, verify local translations with a fluent speaker or official medical allergy card before relying on them.',
  };
}

export function isEnglishSpeakingCountry(countryCode: string): boolean {
  return ['GB', 'US', 'AU', 'NZ', 'CA', 'IE', 'SG', 'FJ'].includes((countryCode || '').toUpperCase());
}

export function getFlightTrackerUrl(flightNumber: string): string {
  const cleaned = flightNumber.replace(/\s+/g, '').toUpperCase();
  const match = cleaned.match(/^([A-Z]{2})(\d+)$/);
  if (!match) return `https://flightaware.com/live/flight/${encodeURIComponent(cleaned)}`;
  const iata = match[1];
  const num = match[2].replace(/^0+/, '') || match[2];
  const iataToIcao: Record<string, string> = {
    JQ: 'JST',
    DL: 'DAL',
    QF: 'QFA',
    FJ: 'FJI',
    VA: 'VOZ',
    NZ: 'ANZ',
    SQ: 'SIA',
    KE: 'KAL',
    OZ: 'AAR',
    JL: 'JAL',
    NH: 'ANA',
    BA: 'BAW',
    UA: 'UAL',
    AA: 'AAL',
    AC: 'ACA',
    EK: 'UAE',
    QR: 'QTR',
    EY: 'ETD',
    CX: 'CPA',
    AF: 'AFR',
    LH: 'DLH',
    KL: 'KLM',
    LX: 'SWR',
    IB: 'IBE',
    TP: 'TAP',
    TK: 'THY',
    TG: 'THA',
    MH: 'MAS',
    GA: 'GIA',
    VN: 'HVN',
    PR: 'PAL',
    TR: 'TGW',
    HA: 'HAL',
    BR: 'EVA',
    CI: 'CAL',
  };
  const prefix = iataToIcao[iata] || iata;
  return `https://flightaware.com/live/flight/${prefix}${num}`;
}
