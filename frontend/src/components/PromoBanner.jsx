import React from "react";
import Eyebrow from "./Eyebrow.jsx";

const COPY = {
  ru: { eyebrow: "НОВАЯ ГЛАВА", title: "Выпуск ограничен.", text: "Каждая вещь создаётся небольшой партией в Бишкеке. Если модель вам откликнулась — не откладывайте.", cta: "Открыть коллекцию" },
  en: { eyebrow: "A NEW CHAPTER", title: "Limited release.", text: "Each piece is made in small batches in Bishkek. If a style speaks to you, do not wait.", cta: "Explore the collection" },
  kg: { eyebrow: "ЖАҢЫ БӨЛҮМ", title: "Чыгарылыш чектелген.", text: "Ар бир буюм Бишкекте аз санда жаралат. Модель жагат — кечиктирбеңиз.", cta: "Коллекцияны көрүү" },
  kz: { eyebrow: "ЖАҢА ТАРАУ", title: "Шығарылым шектеулі.", text: "Әр зат Бішкекте шағын партиямен жасалады. Үлгі ұнаса — кейінге қалдырмаңыз.", cta: "Топтаманы қарау" },
};

export default function PromoBanner({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <div className="promo-banner-inner">
      <Eyebrow>{copy.eyebrow}</Eyebrow>
      <h2>{copy.title}</h2>
      <p>{copy.text}</p>
      <a className="button" href="/collection"><span>{copy.cta}</span><span>↗</span></a>
    </div>
  );
}
