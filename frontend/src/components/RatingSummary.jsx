import React from "react";

const COPY = {
  ru: { title: "Оценка покупателей", reviews: (n) => `${n} ${n === 1 ? "отзыв" : n >= 2 && n <= 4 ? "отзыва" : "отзывов"}`, of: "из 5" },
  en: { title: "Customer rating", reviews: (n) => `${n} ${n === 1 ? "review" : "reviews"}`, of: "out of 5" },
  kg: { title: "Кардарлардын баасы", reviews: (n) => `${n} пикир`, of: "5тен" },
  kz: { title: "Сатып алушылар бағасы", reviews: (n) => `${n} пікір`, of: "5-тен" },
};

function RatingDistributionBar({ stars, count, percent, label }) {
  return (
    <div className="rating-summary-row">
      <span className="rating-summary-star" aria-hidden="true">★ {stars}</span>
      <span className="rating-summary-track" role="img" aria-label={`${stars} — ${count}`}>
        <span style={{ width: `${percent}%` }} />
      </span>
      <span className="rating-summary-count">{count}</span>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default function RatingSummary({ entries, locale = "ru-RU" }) {
  if (!entries?.length) return null;

  const lang = String(locale).split("-")[0];
  const copy = COPY[lang] || COPY.ru;
  const ratings = entries.map((entry) => Math.max(1, Math.min(5, Math.round(Number(entry.review?.rating) || 0))));
  const total = ratings.length;
  const average = ratings.reduce((sum, value) => sum + value, 0) / total;

  return (
    <section className="rating-summary" aria-label={copy.title}>
      <div className="rating-summary-score">
        <strong>{average.toFixed(1)}</strong>
        <span aria-hidden="true">★</span>
        <small>{copy.of}</small>
        <p>{copy.reviews(total)}</p>
      </div>
      <div className="rating-summary-bars">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = ratings.filter((rating) => rating === stars).length;
          return (
            <RatingDistributionBar
              key={stars}
              stars={stars}
              count={count}
              percent={total ? Math.round((count / total) * 100) : 0}
              label={copy.title}
            />
          );
        })}
      </div>
    </section>
  );
}
