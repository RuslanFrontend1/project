import React from "react";
import SectionHeading from "./SectionHeading.jsx";

const COPY = {
  ru: {
    eyebrow: "ДОСТАВКА И ПОЛУЧЕНИЕ", prefix: "Как получить", accent: "ваш заказ.", note: "Два спокойных варианта —\nвыберите удобный при оформлении.",
    options: [
      { icon: "↗", title: "Курьер по Бишкеку", price: "300 сом", text: "Привезём заказ по городу. От 20 000 сом доставка бесплатна." },
      { icon: "⌖", title: "Самовывоз из ателье", price: "Бесплатно", text: "ул. Токтогула, 125 · Вт–Вс, 11:00–20:00. Заодно примерить ещё что-нибудь." },
    ],
  },
  en: {
    eyebrow: "DELIVERY & PICKUP", prefix: "How to receive", accent: "your order.", note: "Two easy options —\npick whichever suits you at checkout.",
    options: [
      { icon: "↗", title: "Bishkek courier", price: "300 KGS", text: "Delivered across the city. Free on orders over 20,000 KGS." },
      { icon: "⌖", title: "Atelier pickup", price: "Free", text: "125 Toktogul St · Tue–Sun, 11:00–20:00. And maybe try something else on." },
    ],
  },
  kg: {
    eyebrow: "ЖЕТКИРҮҮ ЖАНА АЛУУ", prefix: "Буйрутманы кантип", accent: "аласыз.", note: "Эки ыңгайлуу жол —\nбуйрутма берүүдө тандаңыз.",
    options: [
      { icon: "↗", title: "Бишкек боюнча курьер", price: "300 сом", text: "Шаар боюнча жеткиребиз. 20 000 сомдон акысыз." },
      { icon: "⌖", title: "Ательеден алуу", price: "Акысыз", text: "Токтогул көч., 125 · Шейш–Жекш, 11:00–20:00." },
    ],
  },
  kz: {
    eyebrow: "ЖЕТКІЗУ ЖӘНЕ АЛУ", prefix: "Тапсырысты қалай", accent: "аласыз.", note: "Екі ыңғайлы жол —\nрәсімдеу кезінде таңдаңыз.",
    options: [
      { icon: "↗", title: "Бішкек бойынша курьер", price: "300 сом", text: "Қала бойынша жеткіземіз. 20 000 сомнан тегін." },
      { icon: "⌖", title: "Ательеден алу", price: "Тегін", text: "Тоқтоғұл көш., 125 · Сей–Жек, 11:00–20:00." },
    ],
  },
};

function DeliveryOption({ icon, title, price, text }) {
  return (
    <article className="delivery-option">
      <span className="trust-bar-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      <strong className="delivery-option-price">{price}</strong>
      <p>{text}</p>
    </article>
  );
}

export default function DeliveryOptions({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <>
      <SectionHeading eyebrow={copy.eyebrow} titlePrefix={copy.prefix} titleAccent={copy.accent} note={copy.note} />
      <div className="delivery-options-grid">
        {copy.options.map((option) => (
          <DeliveryOption key={option.title} {...option} />
        ))}
      </div>
    </>
  );
}
