import React from "react";
import SectionHeading from "./SectionHeading.jsx";

const COPY = {
  ru: {
    eyebrow: "ОБРАЗЫ СЕЗОНА", prefix: "Носить", accent: "по-своему.", note: "Детали, фактуры и силуэты\nиз новой главы.",
    items: [
      { src: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80", alt: "Образ сезона: верхняя одежда", caption: "Верхняя одежда" },
      { src: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80", alt: "Образ сезона: повседневный образ", caption: "Городской ритм" },
      { src: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80", alt: "Образ сезона: элегантный силуэт", caption: "Вечерний силуэт" },
    ],
  },
  en: {
    eyebrow: "SEASON LOOKS", prefix: "Wear it", accent: "your way.", note: "Details, textures and silhouettes\nfrom the new chapter.",
    items: [
      { src: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80", alt: "Season look: outerwear", caption: "Outerwear" },
      { src: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80", alt: "Season look: everyday style", caption: "City rhythm" },
      { src: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80", alt: "Season look: elegant silhouette", caption: "Evening silhouette" },
    ],
  },
  kg: {
    eyebrow: "СЕЗОНДУН ОБРАЗДАРЫ", prefix: "Өзүңүздүн", accent: "стильде кийиңиз.", note: "Жаңы бөлүмдөн деталдар,\nкездемелер жана силуэттер.",
    items: [
      { src: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80", alt: "Сезон образы: сырткы кийим", caption: "Сырткы кийим" },
      { src: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80", alt: "Сезон образы: күндөлүк образ", caption: "Шаар ритми" },
      { src: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80", alt: "Сезон образы: назик силуэт", caption: "Кечки силуэт" },
    ],
  },
  kz: {
    eyebrow: "МАУСЫМ ОБРАЗДАРЫ", prefix: "Өзіңізше", accent: "киіңіз.", note: "Жаңа тараудан детальдар,\nматалар мен силуэттер.",
    items: [
      { src: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80", alt: "Маусым образы: сырт киім", caption: "Сырт киім" },
      { src: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80", alt: "Маусым образы: күнделікті образ", caption: "Қала ырғағы" },
      { src: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80", alt: "Маусым образы: талғампаз силуэт", caption: "Кешкі силуэт" },
    ],
  },
};

function EditorialItem({ src, alt, caption }) {
  return (
    <figure className="editorial-item">
      <img src={src} alt={alt} loading="lazy" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function EditorialGallery({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <>
      <SectionHeading eyebrow={copy.eyebrow} titlePrefix={copy.prefix} titleAccent={copy.accent} note={copy.note} />
      <div className="editorial-grid">
        {copy.items.map((item) => (
          <EditorialItem key={item.caption} {...item} />
        ))}
      </div>
    </>
  );
}
