import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../translate/TranslationContext';

/* Language of ONE demo device (Data TV, phone, pad). A flag on the device flips that screen in place, like the
   real app: same page, same scroll, only the words change. The rest of the site keeps its language. The text
   itself is translated by the site localizer (TranslationContext), which reads data-lang. */
export const DEVICE_FLAGS = [
  { code: 'km', cc: 'kh', title: 'ភាសាខ្មែរ · Khmer' },
  { code: 'zh', cc: 'cn', title: '中文 · Chinese' },
  { code: 'en', cc: 'gb', title: 'English' },
];
const CC = { km: 'kh', zh: 'cn', en: 'gb', vi: 'vn', tl: 'ph', ms: 'my' };

export function DeviceFlag({ code }) {
  return <img className="device-flag" src={`https://flagcdn.com/w80/${CC[code] || 'gb'}.png`} alt="" draggable="false" />;
}

/** → [lang, setLang, nextLang]. Follows the site until a flag on the device is used; a new site language resets it. */
export function useDeviceLang() {
  const { language } = useTranslation();
  const [own, setOwn] = useState(null);
  const site = useRef(language);
  useEffect(() => { if (site.current !== language) { site.current = language; setOwn(null); } }, [language]);
  const lang = own || language;
  const order = ['en', 'km', 'zh'];
  return [lang, setOwn, () => setOwn(order[(order.indexOf(lang) + 1) % order.length])];
}
