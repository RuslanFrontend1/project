import React from "react";
import SectionHeading from "./SectionHeading.jsx";

const COPY = {
  ru: {
    eyebrow: "УХОД ЗА ВЕЩАМИ", prefix: "Чтобы служило", accent: "дольше.", note: "Небольшие привычки,\nкоторые берегут ткань и силуэт.",
    cards: [
      { icon: "✳", title: "Дайте отдохнуть", text: "После носки дайте вещи отлежаться на плечиках — ткань восстанавливает форму." },
      { icon: "◌", title: "Бережная стирка", text: "Следуйте бирке изделия: деликатные ткани любят низкие температуры и мягкие режимы." },
      { icon: "⌖", title: "Храните правильно", text: "Трикотаж складывайте, верхнюю одежду держите на широких плечиках — без тесноты." },
    ],
  },
  en: {
    eyebrow: "GARMENT CARE", prefix: "Made to last", accent: "longer.", note: "Small habits that protect\nthe fabric and the silhouette.",
    cards: [
      { icon: "✳", title: "Let it rest", text: "After wearing, let the piece rest on a hanger — fabric recovers its shape." },
      { icon: "◌", title: "Gentle washing", text: "Follow the care label: delicate fabrics prefer low temperatures and soft cycles." },
      { icon: "⌖", title: "Store it right", text: "Fold knitwear and hang outerwear on wide hangers — never squeezed." },
    ],
  },
  kg: {
    eyebrow: "КИЙИМГЕ КАМ КӨРҮҮ", prefix: "Узак кызмат", accent: "этүү үчүн.", note: "Кездемени жана силуэтти\nсактаган кичинекей адаттар.",
    cards: [
      { icon: "✳", title: "Тыныктырыңыз", text: "Кийгенден кийин буюмду илгичке илип тыныктырыңыз — кездеме формасын калыбына келтирет." },
      { icon: "◌", title: "Аяр жууңуз", text: "Этикетканы караңыз: назик кездемелерге төмөн температура жана жумшак режим." },
      { icon: "⌖", title: "Туура сактаңыз", text: "Трикотажны бүктөп, сырткы кийимди кең илгичте сактаңыз." },
    ],
  },
  kz: {
    eyebrow: "ЗАТҚА КҮТІМ", prefix: "Ұзақ қызмет", accent: "етуі үшін.", note: "Мата мен силуэтті сақтайтын\nшағын әдеттер.",
    cards: [
      { icon: "✳", title: "Тынықтырыңыз", text: "Кигеннен кейін затты ілгішке іліп тынықтырыңыз — мата пішінін қалпына келтіреді." },
      { icon: "◌", title: "Ұқыпты жуыңыз", text: "Жапсырманы қараңыз: нәзік маталарға төмен температура және жұмсақ режим." },
      { icon: "⌖", title: "Дұрыс сақтаңыз", text: "Трикотажны бүктеп, сырт киімді кең ілгіште сақтаңыз." },
    ],
  },
};

function CareCard({ icon, title, text }) {
  return (
    <article className="value-card">
      <span className="value-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

export default function GarmentCare({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <>
      <SectionHeading eyebrow={copy.eyebrow} titlePrefix={copy.prefix} titleAccent={copy.accent} note={copy.note} />
      <div className="values-grid">
        {copy.cards.map((card) => (
          <CareCard key={card.title} {...card} />
        ))}
      </div>
    </>
  );
}
