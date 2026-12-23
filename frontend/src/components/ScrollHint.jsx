import React from "react";

const LABELS = { ru: "Листайте вниз", en: "Scroll down", kg: "Төмөн караңыз", kz: "Төмен қараңыз" };

export default function ScrollHint({ language = "ru" }) {
  return (
    <div className="scroll-hint" aria-hidden="true">
      <span>{LABELS[language] || LABELS.ru}</span>
      <span className="scroll-hint-arrow">↓</span>
    </div>
  );
}
