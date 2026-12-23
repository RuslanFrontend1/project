import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import ProductSkeleton from "./components/ProductSkeleton.jsx";
import Catalog from "./components/Catalog.jsx";
import CustomerReviews from "./components/CustomerReviews.jsx";
import CartItems from "./components/CartItems.jsx";
import WishlistItems from "./components/WishlistItems.jsx";
import LegalPage from "./components/LegalPage.jsx";
import TrustBar from "./components/TrustBar.jsx";
import HeroStats from "./components/HeroStats.jsx";
import BackToTop from "./components/BackToTop.jsx";
import AtelierSteps from "./components/AtelierSteps.jsx";
import FooterExtras from "./components/FooterExtras.jsx";
import CatalogHint from "./components/CatalogHint.jsx";
import CategoryCards from "./components/CategoryCards.jsx";
import PromoBanner from "./components/PromoBanner.jsx";
import EditorialGallery from "./components/EditorialGallery.jsx";
import DeliveryOptions from "./components/DeliveryOptions.jsx";
import GarmentCare from "./components/GarmentCare.jsx";
import NewsletterPerks from "./components/NewsletterPerks.jsx";
import ScrollHint from "./components/ScrollHint.jsx";

const legalDocuments = {
  terms: {
    ru: {
      title: "Условия заказа",
      intro: "Черновик для проверки перед публикацией. Это не юридическая консультация.",
      sections: [
        ["Продавец", "Продавец: [укажите юридическое наименование, регистрационные данные и адрес]. Контакты для вопросов: [укажите email и телефон]."],
        ["Оформление и цена", "Заказ отправляется после заполнения формы. Он подтверждается после проверки наличия и связи с покупателем. Цены, налоги и возможные дополнительные расходы должны быть указаны продавцом до запуска."],
        ["Оплата", "Доступные способы оплаты отображаются при оформлении. Stripe Checkout доступен только при включённой и проверенной настройке; если он недоступен, выберите другой показанный способ."],
        ["Заказы и поддержка", "Статус заказа можно проверить в личном кабинете для авторизованного аккаунта. По заказам, оформленным без аккаунта, свяжитесь с магазином по указанным продавцом контактам."]
      ]
    },
    en: {
      title: "Order terms",
      intro: "Draft for review before publication. This is not legal advice.",
      sections: [
        ["Seller", "Seller: [add legal name, registration details and address]. Contact for questions: [add email and phone]."],
        ["Orders and prices", "An order is submitted through the checkout form and confirmed after availability is checked and the store contacts the customer. The seller must state prices, taxes and any additional charges before launch."],
        ["Payment", "Available payment methods are shown at checkout. Stripe Checkout is available only when explicitly enabled and verified; choose another displayed method if it is unavailable."],
        ["Order support", "Signed-in customers can check order status in their account. For guest orders, contact the store using the seller contact details above."]
      ]
    }
  },
  delivery: {
    ru: {
      title: "Доставка и получение",
      intro: "Черновик. Условия ниже отражают текущие варианты на сайте; сроки нужно подтвердить перед публикацией.",
      sections: [
        ["Курьер", "Сейчас на сайте указана курьерская доставка по Бишкеку за 300 сом. Для заказа от 20 000 сом доставка отображается как бесплатная."],
        ["Самовывоз", "Самовывоз из ателье отображается как бесплатный вариант. Точный адрес и часы выдачи необходимо подтвердить перед запуском."],
        ["Сроки и доступность", "[Укажите сроки сборки и доставки, зоны обслуживания, порядок отслеживания и действия при задержке. Географию доставки следует подтвердить отдельно.]"],
        ["Вопросы", "По вопросам доставки используйте контакты продавца: [укажите email и телефон]."]
      ]
    },
    en: {
      title: "Delivery and collection",
      intro: "Draft. The options below reflect the current site; confirm delivery times before publication.",
      sections: [
        ["Courier", "The site currently lists courier delivery in Bishkek for 300 KGS. Delivery is shown as free for orders of 20,000 KGS or more."],
        ["Collection", "Free collection from the atelier is currently offered. Confirm the collection address and opening hours before launch."],
        ["Timing and coverage", "[Add preparation and delivery times, service areas, tracking details and what happens if delivery is delayed. Confirm geographic coverage separately.]"],
        ["Questions", "For delivery questions, contact the seller: [add email and phone]."]
      ]
    }
  },
  returns: {
    ru: {
      title: "Возврат и обмен",
      intro: "Черновик для согласования с применимыми правилами защиты прав потребителей до публикации.",
      sections: [
        ["Как обратиться", "Свяжитесь с продавцом по адресу [укажите email] или телефону [укажите номер], сообщите номер заказа и причину обращения."],
        ["Сроки и состояние товара", "[Укажите срок обращения, требования к состоянию товара, комплектности и подтверждению покупки в соответствии с применимым законодательством.]"],
        ["Возврат денег", "[Опишите сроки и способ возврата денег, включая порядок для наличной оплаты и платежей через платёжный сервис.]"],
        ["Исключения", "Любые исключения из права на возврат должны быть проверены на соответствие применимому законодательству. Не публикуйте этот черновик как окончательную политику."]
      ]
    },
    en: {
      title: "Returns and exchanges",
      intro: "Draft to be checked against applicable consumer-protection rules before publication.",
      sections: [
        ["How to contact us", "Contact the seller at [add email] or [add phone], and include your order number and reason for contacting us."],
        ["Time limits and item condition", "[Specify the request period, item-condition requirements and proof of purchase in line with applicable law.]"],
        ["Refunds", "[State the refund time and method, including how refunds are handled for cash payments and payments made through a payment provider.]"],
        ["Exceptions", "Any limits on return rights must be checked against applicable law. Do not publish this draft as a final policy."]
      ]
    }
  },
  privacy: {
    ru: {
      title: "Конфиденциальность",
      intro: "Черновик. Заполните данные оператора и проверьте текст по требованиям применимого законодательства.",
      sections: [
        ["Какие данные используются", "При заказе сайт запрашивает имя, email, телефон, адрес доставки и состав заказа. Эти данные нужны для оформления, доставки, связи с покупателем и поддержки."],
        ["Передача данных", "Для работы заказа данные могут обрабатываться хостингом сайта, сервером магазина, почтовым сервисом и выбранным платёжным провайдером. Укажите фактически используемых операторов и ссылки на их документы: [список провайдеров]."],
        ["Срок хранения и права", "[Укажите сроки хранения, порядок запросов на доступ, исправление или удаление данных и законные основания обработки.]"],
        ["Контакт оператора", "Оператор данных: [укажите юридическое наименование и адрес]. Запросы о персональных данных: [укажите email]."]
      ]
    },
    en: {
      title: "Privacy notice",
      intro: "Draft. Add the controller details and review this text against applicable law.",
      sections: [
        ["Information used", "Checkout requests a name, email, phone number, delivery address and order details. The store uses them to process and deliver orders, contact customers and provide support."],
        ["Sharing", "Order data may be processed by the site's hosting, store server, email service and selected payment provider. List the providers actually used and link to their notices: [provider list]."],
        ["Retention and rights", "[Specify retention periods, how to request access, correction or deletion, and the legal basis for processing.]"],
        ["Data controller", "Controller: [add legal name and address]. Privacy requests: [add email]."]
      ]
    }
  }
};

export function mountLegalPage(type) {
  const element = document.getElementById("legalPageRoot");
  if (!element || !legalDocuments[type]) return;
  element.classList.remove("hidden");
  const root = createRoot(element);
  const storedLanguage = () => {
    try {
      return JSON.parse(localStorage.getItem("vv-language-v1") || '"ru"');
    } catch {
      return "ru";
    }
  };
  const render = (language = storedLanguage()) => {
    const document = legalDocuments[type];
    const copy = document[language] || document.ru;
    flushSync(() => root.render(<LegalPage copy={copy} language={language} />));
  };
  render();
  window.addEventListener("vv:language-change", (event) => render(event.detail?.language));
}

export function mountStorefrontViews() {
  const catalogElement = document.getElementById("productGrid");
  const reviewsElement = document.getElementById("customerReviews");
  const cartElement = document.getElementById("cartItems");
  const wishlistElement = document.getElementById("wishlistItems");
  if (!catalogElement || !reviewsElement || !cartElement || !wishlistElement) {
    throw new Error("Storefront React mount points are missing.");
  }

  const catalogRoot = createRoot(catalogElement);
  const reviewsRoot = createRoot(reviewsElement);
  const cartRoot = createRoot(cartElement);
  const wishlistRoot = createRoot(wishlistElement);

  const storedLanguage = () => {
    try {
      return JSON.parse(localStorage.getItem("vv-language-v1") || '"ru"');
    } catch {
      return "ru";
    }
  };
  const staticViews = [
    ["trustBarRoot", TrustBar],
    ["heroStatsRoot", HeroStats],
    ["backToTopRoot", BackToTop],
    ["atelierStepsRoot", AtelierSteps],
    ["footerExtrasRoot", FooterExtras],
    ["catalogHintRoot", CatalogHint],
    ["categoryCardsRoot", CategoryCards],
    ["promoBannerRoot", PromoBanner],
    ["editorialGalleryRoot", EditorialGallery],
    ["deliveryOptionsRoot", DeliveryOptions],
    ["garmentCareRoot", GarmentCare],
    ["newsletterPerksRoot", NewsletterPerks],
    ["scrollHintRoot", ScrollHint],
  ]
    .map(([id, Component]) => {
      const element = document.getElementById(id);
      return element ? { Component, root: createRoot(element) } : null;
    })
    .filter(Boolean);
  const renderStaticViews = (language = storedLanguage()) => {
    staticViews.forEach(({ Component, root }) => {
      flushSync(() => root.render(<Component language={language} />));
    });
  };
  renderStaticViews();
  window.addEventListener("vv:language-change", (event) => renderStaticViews(event.detail?.language));

  window.VVReact = {
    renderCatalog(props) {
      flushSync(() => catalogRoot.render(<Catalog {...props} />));
    },
    renderProductSkeletons(count) {
      flushSync(() =>
        catalogRoot.render(
          Array.from({ length: count }, (_, index) => (
            <ProductSkeleton key={index} />
          )),
        ),
      );
    },
    renderCustomerReviews(props) {
      flushSync(() => reviewsRoot.render(<CustomerReviews {...props} />));
    },
    renderCart(props) {
      flushSync(() => cartRoot.render(<CartItems {...props} />));
    },
    renderWishlist(props) {
      flushSync(() => wishlistRoot.render(<WishlistItems {...props} />));
    },
  };
}
