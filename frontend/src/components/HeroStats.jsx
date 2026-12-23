import React from "react";

const COPY = {
  ru: [
    { value: "Бишкек", label: "ателье и примерка" },
    { value: "20 000 сом", label: "бесплатная доставка от" },
    { value: "300 сом", label: "курьер по городу" },
  ],
  en: [
    { value: "Bishkek", label: "atelier & fitting" },
    { value: "20,000 KGS", label: "free delivery from" },
    { value: "300 KGS", label: "courier in the city" },
  ],
  kg: [
    { value: "Бишкек", label: "ателье жана кийип көрүү" },
    { value: "20 000 сом", label: "акысыз жеткирүү от" },
    { value: "300 сом", label: "шаар боюнча курьер" },
  ],
  kz: [
    { value: "Бішкек", label: "ателье және киіп көру" },
    { value: "20 000 сом", label: "тегін жеткізу бастап" },
    { value: "300 сом", label: "қала бойынша курьер" },
  ],
};

function HeroStat({ value, label }) {
  return (
    <div className="hero-stat">
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}

export default function HeroStats({ language = "ru" }) {
  const items = COPY[language] || COPY.ru;
  return (
    <div className="hero-stats" aria-label="VELVET & VOID">
      {items.map((item) => (
        <HeroStat key={item.label} {...item} />
      ))}
    </div>
  );
}
