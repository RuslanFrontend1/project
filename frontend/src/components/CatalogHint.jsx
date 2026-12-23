import React, { useState } from "react";

const COPY = {
  ru: { text: "Подсказка: нажмите на размер в карточке изделия, чтобы сразу добавить его в корзину.", close: "Скрыть подсказку" },
  en: { text: "Tip: tap a size on a product card to add it to your cart right away.", close: "Dismiss tip" },
  kg: { text: "Кеңеш: буюмду себетке дароо кошуу үчүн картадагы өлчөмдү басыңыз.", close: "Кеңеш жабуу" },
  kz: { text: "Кеңес: затты себетке бірден қосу үшін картадағы өлшемді басыңыз.", close: "Кеңесті жабу" },
};

const STORAGE_KEY = "vv-catalog-hint-dismissed-v1";

function readDismissed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export default function CatalogHint({ language = "ru" }) {
  const [dismissed, setDismissed] = useState(readDismissed);
  if (dismissed) return null;

  const copy = COPY[language] || COPY.ru;
  const close = () => {
    setDismissed(true);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // localStorage may be unavailable; hiding for this session is enough.
    }
  };

  return (
    <div className="catalog-hint" role="note">
      <span aria-hidden="true">✳</span>
      <p>{copy.text}</p>
      <button type="button" className="catalog-hint-close" aria-label={copy.close} onClick={close}>×</button>
    </div>
  );
}
