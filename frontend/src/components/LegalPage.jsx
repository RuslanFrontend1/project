import React from "react";
import Eyebrow from "./Eyebrow.jsx";

export default function LegalPage({ copy, language }) {
  const draftLabel = language === "en"
    ? "DRAFT — complete the bracketed information and obtain legal review before publishing."
    : "ЧЕРНОВИК — заполните данные в квадратных скобках и получите юридическую проверку перед публикацией.";

  return (
    <article className="legal-page">
      <a className="text-link" href="/">← {language === "en" ? "Back to store" : "Вернуться в магазин"}</a>
      <Eyebrow>VELVET & VOID · {language === "en" ? "STORE INFORMATION" : "ИНФОРМАЦИЯ МАГАЗИНА"}</Eyebrow>
      <h1>{copy.title}</h1>
      <p className="legal-draft-notice" role="note">{draftLabel}</p>
      <p className="legal-intro">{copy.intro}</p>
      {copy.sections.map(([heading, text]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{text}</p>
        </section>
      ))}
    </article>
  );
}
