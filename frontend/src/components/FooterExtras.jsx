import React from "react";

const COPY = {
  ru: {
    navTitle: "Навигация",
    nav: [["Коллекция", "/collection"], ["Философия", "/story"], ["Отзывы", "/reviews"], ["Вопросы", "/faq"], ["Ателье", "/atelier"]],
    shopTitle: "Покупателям",
    shop: [["Условия заказа", "/terms"], ["Доставка", "/delivery"], ["Возврат", "/returns"], ["Конфиденциальность", "/privacy"]],
    contactTitle: "Ателье",
    contacts: [
      ["⌖", "Бишкек, ул. Токтогула, 125"],
      ["◌", "Вт–Вс · 11:00–20:00"],
      ["✳", "MBANK / O!Деньги · карта"],
    ],
  },
  en: {
    navTitle: "Navigation",
    nav: [["Collection", "/collection"], ["Philosophy", "/story"], ["Reviews", "/reviews"], ["FAQ", "/faq"], ["Atelier", "/atelier"]],
    shopTitle: "Customers",
    shop: [["Order terms", "/terms"], ["Delivery", "/delivery"], ["Returns", "/returns"], ["Privacy", "/privacy"]],
    contactTitle: "Atelier",
    contacts: [
      ["⌖", "Bishkek, 125 Toktogul St"],
      ["◌", "Tue–Sun · 11:00–20:00"],
      ["✳", "MBANK / O!Money · card"],
    ],
  },
  kg: {
    navTitle: "Навигация",
    nav: [["Коллекция", "/collection"], ["Философия", "/story"], ["Пикирлер", "/reviews"], ["Суроолор", "/faq"], ["Ателье", "/atelier"]],
    shopTitle: "Сатып алуучуларга",
    shop: [["Буйрутма шарттары", "/terms"], ["Жеткирүү", "/delivery"], ["Кайтаруу", "/returns"], ["Купуялык", "/privacy"]],
    contactTitle: "Ателье",
    contacts: [
      ["⌖", "Бишкек, Токтогул көч., 125"],
      ["◌", "Шейш–Жекш · 11:00–20:00"],
      ["✳", "MBANK / O!Деньги · карта"],
    ],
  },
  kz: {
    navTitle: "Навигация",
    nav: [["Топтама", "/collection"], ["Философия", "/story"], ["Пікірлер", "/reviews"], ["Сұрақтар", "/faq"], ["Ателье", "/atelier"]],
    shopTitle: "Сатып алушыларға",
    shop: [["Тапсырыс шарттары", "/terms"], ["Жеткізу", "/delivery"], ["Қайтару", "/returns"], ["Конфиденциалдылық", "/privacy"]],
    contactTitle: "Ателье",
    contacts: [
      ["⌖", "Бішкек, Тоқтоғұл көш., 125"],
      ["◌", "Сей–Жек · 11:00–20:00"],
      ["✳", "MBANK / O!Деньги · карта"],
    ],
  },
};

function FooterColumn({ title, children }) {
  return (
    <nav className="footer-column" aria-label={title}>
      <h3>{title}</h3>
      {children}
    </nav>
  );
}

function FooterContactItem({ icon, text }) {
  return (
    <p className="footer-contact-item">
      <span aria-hidden="true">{icon}</span>
      {text}
    </p>
  );
}

export default function FooterExtras({ language = "ru" }) {
  const copy = COPY[language] || COPY.ru;
  return (
    <div className="footer-extras">
      <FooterColumn title={copy.navTitle}>
        <ul>
          {copy.nav.map(([label, href]) => (
            <li key={href}><a href={href}>{label}</a></li>
          ))}
        </ul>
      </FooterColumn>
      <FooterColumn title={copy.shopTitle}>
        <ul>
          {copy.shop.map(([label, href]) => (
            <li key={href}><a href={href}>{label}</a></li>
          ))}
        </ul>
      </FooterColumn>
      <FooterColumn title={copy.contactTitle}>
        {copy.contacts.map(([icon, text]) => (
          <FooterContactItem key={text} icon={icon} text={text} />
        ))}
      </FooterColumn>
    </div>
  );
}
