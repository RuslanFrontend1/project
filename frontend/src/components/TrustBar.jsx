import React from "react";

const COPY = {
  ru: [
    { icon: "↗", title: "Бесплатная доставка", text: "Курьер по Бишкеку — бесплатно от 20 000 сом" },
    { icon: "⌖", title: "Примерка в ателье", text: "ул. Токтогула, 125 · Вт–Вс, 11:00–20:00" },
    { icon: "✳", title: "Небольшие тиражи", text: "Выпускаем ограниченно — осознанный выбор" },
    { icon: "◌", title: "Удобная оплата", text: "MBANK / O!Деньги и карта" },
  ],
  en: [
    { icon: "↗", title: "Free delivery", text: "Bishkek courier — free on orders over 20,000 KGS" },
    { icon: "⌖", title: "Atelier fitting", text: "125 Toktogul St · Tue–Sun, 11:00–20:00" },
    { icon: "✳", title: "Small-batch releases", text: "Limited runs, chosen with intention" },
    { icon: "◌", title: "Easy payment", text: "MBANK / O!Money and card" },
  ],
  kg: [
    { icon: "↗", title: "Акысыз жеткирүү", text: "Бишкек боюнча курьер · 20 000 сомдон акысыз" },
    { icon: "⌖", title: "Ательеде кийип көрүү", text: "Токтогул көч., 125 · Шейш–Жекш, 11:00–20:00" },
    { icon: "✳", title: "Аз сандагы чыгарылыш", text: "Чектелген партиялар — аң-сезимдүү тандоо" },
    { icon: "◌", title: "Ыңгайлуу төлөм", text: "MBANK / O!Деньги жана карта" },
  ],
  kz: [
    { icon: "↗", title: "Тегін жеткізу", text: "Бішкек бойынша курьер · 20 000 сомнан тегін" },
    { icon: "⌖", title: "Ательеде киіп көру", text: "Тоқтоғұл көш., 125 · Сей–Жек, 11:00–20:00" },
    { icon: "✳", title: "Шағын топтамалар", text: "Шектеулі партиялар — саналы таңдау" },
    { icon: "◌", title: "Ыңғайлы төлем", text: "MBANK / O!Деньги және карта" },
  ],
};

function TrustBarItem({ icon, title, text }) {
  return (
    <div className="trust-bar-item">
      <span className="trust-bar-icon" aria-hidden="true">{icon}</span>
      <div>
        <strong>{title}</strong>
        <small>{text}</small>
      </div>
    </div>
  );
}

export default function TrustBar({ language = "ru" }) {
  const items = COPY[language] || COPY.ru;
  return (
    <div className="trust-bar-grid">
      {items.map((item) => (
        <TrustBarItem key={item.title} {...item} />
      ))}
    </div>
  );
}
