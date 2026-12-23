import React, { useEffect, useState } from "react";

const LABELS = {
  ru: "Наверх",
  en: "Back to top",
  kg: "Жогору",
  kz: "Жоғары",
};

export default function BackToTop({ language = "ru" }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const label = LABELS[language] || LABELS.ru;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <button
      type="button"
      className={`back-to-top${visible ? " is-visible" : ""}`}
      aria-label={label}
      title={label}
      hidden={!visible}
      onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })}
    >
      <span aria-hidden="true">↑</span>
    </button>
  );
}
