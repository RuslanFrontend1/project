import React from "react";

const COPY = {
  ru: ["Редкие письма — о новых историях", "Ранний доступ к ограниченным выпускам", "Без спама, отписка в любой момент"],
  en: ["Occasional letters about new stories", "Early access to limited releases", "No spam, unsubscribe anytime"],
  kg: ["Жаңы окуялар тууралуу сейрек каттар", "Чектелген чыгарылыштарга эрте жеткилик", "Ашыкча кат жок, каалаган убакта баш тартуу"],
  kz: ["Жаңа әңгімелер туралы сирек хаттар", "Шектеулі шығарылымдарға ерте қол жетімділік", "Спам жоқ, кез келген уақытта бас тарту"],
};

export default function NewsletterPerks({ language = "ru" }) {
  const items = COPY[language] || COPY.ru;
  return (
    <ul className="newsletter-perks">
      {items.map((item) => (
        <li key={item}><span aria-hidden="true">✳</span>{item}</li>
      ))}
    </ul>
  );
}
