import React from "react";
import Eyebrow from "./Eyebrow.jsx";

const COPY = {
  ru: {
    eyebrow: "КАК ПРОХОДИТ ПРИМЕРКА",
    title: "Три шага — и вещь ваша.",
    steps: [
      { title: "Запишитесь на сайте", text: "Выберите дату и время — мы напишем, чтобы подтвердить визит." },
      { title: "Приходите в ателье", text: "ул. Токтогула, 125 · Вт–Вс, 11:00–20:00. Примерьте коллекцию в спокойной обстановке." },
      { title: "Подберите свою посадку", text: "Посмотрите ткани, задайте вопросы — и выберите размер, в котором вам по-настоящему комфортно." },
    ],
  },
  en: {
    eyebrow: "HOW A FITTING WORKS",
    title: "Three steps — and it is yours.",
    steps: [
      { title: "Book on the site", text: "Pick a date and time — we will message you to confirm." },
      { title: "Visit the atelier", text: "125 Toktogul St · Tue–Sun, 11:00–20:00. Try the collection at an easy pace." },
      { title: "Find your fit", text: "Feel the fabrics, ask questions, and choose the size you truly feel yourself in." },
    ],
  },
  kg: {
    eyebrow: "КИЙИП КӨРҮҮ КАНТИП ӨТӨТ",
    title: "Үч кадам — жана буюм сиздики.",
    steps: [
      { title: "Сайттан жазылыңыз", text: "Күнү менен убактысын тандаңыз — биз ырастоо үчүн жазабыз." },
      { title: "Ательеге келиңиз", text: "Токтогул көч., 125 · Шейш–Жекш, 11:00–20:00. Коллекцияны тынч атмосферада кийип көрүңүз." },
      { title: "Өз өлчөмүңүздү табыңыз", text: "Кездемелерди кармаңыз, суроо бериңиз — ыңгайлуу өлчөмдү тандаңыз." },
    ],
  },
  kz: {
    eyebrow: "КИІП КӨРУ ҚАЛАЙ ӨТЕДІ",
    title: "Үш қадам — және зат сіздікі.",
    steps: [
      { title: "Сайтта жазылыңыз", text: "Күні мен уақытын таңдаңыз — біз растау үшін жазамыз." },
      { title: "Ательеге келіңіз", text: "Тоқтоғұл көш., 125 · Сей–Жек, 11:00–20:00. Топтаманы тыныш жағдайда киіп көріңіз." },
      { title: "Өз өлшеміңізді табыңыз", text: "Маталарды ұстаңыз, сұрақ қойыңыз — ыңғайлы өлшемді таңдаңыз." },
    ],
  },
};

function AtelierStep({ index, title, text }) {
  return (
    <article className="atelier-step">
      <span className="atelier-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

export default function AtelierSteps({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <div className="atelier-steps-inner">
      <Eyebrow>{copy.eyebrow}</Eyebrow>
      <h3 className="atelier-steps-title">{copy.title}</h3>
      <div className="atelier-steps-grid">
        {copy.steps.map((step, index) => (
          <AtelierStep key={step.title} index={index} {...step} />
        ))}
      </div>
    </div>
  );
}
