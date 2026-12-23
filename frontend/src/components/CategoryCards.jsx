import React from "react";
import SectionHeading from "./SectionHeading.jsx";

const COPY = {
  ru: {
    eyebrow: "ПО КАТЕГОРИЯМ", prefix: "Выберите", accent: "своё настроение.", note: "Три направления сезона —\nкаждое со своим характером.",
    cards: [
      { title: "Верхняя одежда", text: "Пальто и куртки, в которых тепло и спокойно.", href: "/collection" },
      { title: "Костюмы", text: "Силуэты с характером — для города и вечера.", href: "/collection" },
      { title: "Трикотаж", text: "Мягкие фактуры для тихой силы каждого дня.", href: "/collection" },
    ],
    open: "Смотреть",
  },
  en: {
    eyebrow: "BY CATEGORY", prefix: "Choose", accent: "your mood.", note: "Three directions this season —\neach with its own character.",
    cards: [
      { title: "Outerwear", text: "Coats and jackets that keep you warm and calm.", href: "/collection" },
      { title: "Suits", text: "Silhouettes with character — for city and evening.", href: "/collection" },
      { title: "Knitwear", text: "Soft textures for quiet strength, every day.", href: "/collection" },
    ],
    open: "Explore",
  },
  kg: {
    eyebrow: "КАТЕГОРИЯЛАР БОЮНЧА", prefix: "Өзүңүздү", accent: "тандаңыз.", note: "Сезондун үч багыты —\nар бири өз мүнөзү менен.",
    cards: [
      { title: "Сырткы кийим", text: "Жылуу жана тынч пальто менен курткалар.", href: "/collection" },
      { title: "Костюмдар", text: "Мүнөзү бар силуэттер — шаар жана кече үчүн.", href: "/collection" },
      { title: "Трикотаж", text: "Ар күнгө жумшак күч берген назик кездемелер.", href: "/collection" },
    ],
    open: "Кароо",
  },
  kz: {
    eyebrow: "САНАТТАР БОЙЫНША", prefix: "Өзіңіздің", accent: "көңіл-күйіңізді таңдаңыз.", note: "Маусымның үш бағыты —\nәрқайсысы өз мінезімен.",
    cards: [
      { title: "Сырт киім", text: "Жылы әрі тыныш пальто мен күртешелер.", href: "/collection" },
      { title: "Костюмдер", text: "Мінезі бар силуэттер — қала мен кеш үшін.", href: "/collection" },
      { title: "Трикотаж", text: "Күн сайынғы тыныш күшке жұмсақ маталар.", href: "/collection" },
    ],
    open: "Қарау",
  },
};

function CategoryCard({ index, title, text, href, openLabel }) {
  return (
    <a className="category-card" href={href}>
      <span className="category-card-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="text-link">{openLabel}<span>↗</span></span>
    </a>
  );
}

export default function CategoryCards({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <>
      <SectionHeading eyebrow={copy.eyebrow} titlePrefix={copy.prefix} titleAccent={copy.accent} note={copy.note} />
      <div className="category-cards-grid">
        {copy.cards.map((card, index) => (
          <CategoryCard key={card.title} index={index} openLabel={copy.open} {...card} href={`/collection?category=${["outerwear", "suits", "knitwear"][index]}`} />
        ))}
      </div>
    </>
  );
}
