/**
 * Voice Co-pilot adapter.
 * Local prototype uses deterministic multilingual templates; in AWS v0.1 this swaps
 * directly to Amazon Transcribe (STT) -> Bedrock (reasoning/classification) -> Polly (TTS).
 */
const HAZARD_LABELS = {
  fog: {
    en: 'Dense Fog',
    hi: 'घना कोहरा',
    pa: 'ਸੰਘਣੀ ਧੁੰਦ',
    mr: 'दाट धुके',
  },
  accident: {
    en: 'Crash / Pile-up',
    hi: 'दुर्घटना / जाम',
    pa: 'ਹਾਦਸਾ',
    mr: 'अपघात',
  },
  slow_traffic: {
    en: 'Slow Traffic',
    hi: 'धीमा यातायात',
    pa: 'ਧੀਮਾ ਟ੍ਰੈਫਿਕ',
    mr: 'धीमी वाहतूक',
  },
  road_block: {
    en: 'Road Block',
    hi: 'रास्ता बंद',
    pa: 'ਸੜਕ ਬੰਦ',
    mr: 'रस्ता बंद',
  },
  slippery: {
    en: 'Slippery Road',
    hi: 'फिसलन भरी सड़क',
    pa: 'ਤਿਲਕਣ ਵਾਲੀ ਸੜਕ',
    mr: 'निसरडा रस्ता',
  },
  clear: {
    en: 'Clear Ahead',
    hi: 'आगे साफ़ है',
    pa: 'ਅੱਗੇ ਸਾਫ਼ ਹੈ',
    mr: 'पुढे मोकळे आहे',
  },
};

function classifyVoiceReport(transcript = '', fallbackType = 'fog') {
  const lower = transcript.toLowerCase();
  if (/crash|accident|pile|takkar|hadisa|दुर्घटना|टक्कर|अपघात/.test(lower)) return 'accident';
  if (/block|band|closed|barricade|रोक|बंद/.test(lower)) return 'road_block';
  if (/slow|jam|traffic|ruka|धीमा|जाम/.test(lower)) return 'slow_traffic';
  if (/slip|ice|wet|oil|फिसल/.test(lower)) return 'slippery';
  if (/clear|saaf|khula|साफ़|साफ|मोकळ/.test(lower)) return 'clear';
  if (/fog|kohra|dhund|mist|visibility|कोहरा|धुंध|धुके|ਧੁੰਦ/.test(lower)) return 'fog';
  return HAZARD_LABELS[fallbackType] ? fallbackType : 'fog';
}

function buildProactiveWarning(hazard, distanceMeters = 1800, lang = 'en') {
  const distText =
    distanceMeters >= 1000
      ? `${(distanceMeters / 1000).toFixed(1)} km`
      : `${Math.round(distanceMeters / 50) * 50} m`;

  if (lang === 'hi') {
    const label = HAZARD_LABELS[hazard.type]?.hi || 'खतरा';
    return `${label} ${distText} आगे है। गति 40 किमी/घंटा रखें और पार्किंग लाइट जलाएं।`;
  }
  if (lang === 'pa') {
    const label = HAZARD_LABELS[hazard.type]?.pa || 'ਖਤਰਾ';
    return `${label} ${distText} ਅੱਗੇ ਹੈ। ਰਫ਼ਤਾਰ ਹੌਲੀ ਰੱਖੋ ਅਤੇ ਫਾਗ ਲਾਈਟ ਜਗਾਓ।`;
  }
  if (lang === 'mr') {
    const label = HAZARD_LABELS[hazard.type]?.mr || 'धोका';
    return `${label} ${distText} पुढे आहे। वेग कमी ठेवा आणि फॉग लाईट सुरू करा।`;
  }

  const recommendations = {
    fog: 'slow to 40 km/h, fog lamps on, rest stop ahead on left in 800 m',
    accident: 'right lane affected, shift left early and turn on hazard flashers',
    slow_traffic: 'crawl pace ahead, keep 4-second braking gap',
    road_block: 'prepare to detour at next toll exit',
    slippery: 'avoid sudden braking and engine-brake gently',
    clear: 'visibility improving over 2 km, stay alert for stray patches',
  };

  const label = HAZARD_LABELS[hazard.type]?.en || 'Hazard';
  return `${label} ahead in ${distText}; ${recommendations[hazard.type] || 'reduce speed and stay alert'}.`;
}

module.exports = {
  HAZARD_LABELS,
  classifyVoiceReport,
  buildProactiveWarning,
};
