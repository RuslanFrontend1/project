import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

function ProductSkeleton() {
  return (
    <div className="product-skeleton" aria-hidden="true">
      <div />
      <i />
      <i />
    </div>
  );
}

function ProductCard({
  product,
  index,
  cart,
  wishlist,
  translate,
  productText,
  formatPrice,
  fallbackImage,
  maxCartQuantity,
  inventoryText,
}) {
  const name = productText(product, "name");
  const favorite = wishlist.includes(product.id);
  const sizes = product.sizes || ["XS", "S", "M", "L"];
  const stock = product.stock || {};
  const available = product.availability_status === "available";

  return (
    <article
      className="product-card"
      style={{ animationDelay: `${Math.min(index * 45, 250)}ms` }}
      data-product-id={product.id}
    >
      <div className="product-image-wrap">
        <img
          src={product.image}
          alt={name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = fallbackImage;
          }}
        />
        {product.badge && (
          <span className="product-flag">{translate(product.badge)}</span>
        )}
        <button
          className={`favorite-button${favorite ? " active" : ""}`}
          data-action="favorite"
          data-id={product.id}
          aria-label={translate("favoritesOnly")}
          aria-pressed={favorite}
        >
          {favorite ? "♥" : "♡"}
        </button>
        <button
          className="quick-add"
          data-action="details"
          data-id={product.id}
        >
          {translate("quickView")} <span>↗</span>
        </button>
      </div>
      <div className="product-info">
        <span className="product-category">
          {translate(product.category)}
        </span>
        <h3
          className="product-name"
          data-action="details"
          data-id={product.id}
        >
          {name}
        </h3>
        <span className="product-price">{formatPrice(product.price)}</span>
        <span
          className={`product-availability product-availability-${product.availability_status || "unavailable"}`}
          data-status={product.availability_status || "unavailable"}
        >
          {inventoryText(product.availability_status || "unavailable")}
        </span>
        <div className="card-size-picker">
          <span>{translate("chooseSize")}</span>
          <div className="card-size-options">
            {sizes.map((size) => {
              const quantity =
                cart.find(
                  (item) => item.id === product.id && item.size === size,
                )?.quantity || 0;
              const remaining = Number(stock[size]) || 0;

              return (
                <button
                  key={size}
                  className={`card-size-button${quantity ? " in-cart" : ""}`}
                  type="button"
                  data-action="quick-size"
                  data-id={product.id}
                  data-size={size}
                  aria-label={`${translate("addToCart")}: ${name} · ${size}`}
                  disabled={!available || quantity >= Math.min(maxCartQuantity, remaining)}
                >
                  {size}
                  {quantity > 0 && (
                    <span aria-hidden="true">{quantity}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div className="product-meta">
          <span className="product-rating">
            ★ {Number(product.rating || 0).toFixed(1)}{" "}
            <span style={{ color: "var(--soft)" }}>
              ({Number(product.reviews || 0)})
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}

function Catalog({ products, ...props }) {
  return products.map((product, index) => (
    <ProductCard
      key={product.id}
      product={product}
      index={index}
      {...props}
    />
  ));
}

function CustomerReviews({
  entries,
  products,
  locale,
  translate,
  productText,
}) {
  if (!entries.length) {
    return (
      <div className="reviews-empty">
        <span aria-hidden="true">✳</span>
        <h3>{translate("reviewsEmptyTitle")}</h3>
        <p>{translate("reviewsEmptyText")}</p>
        <a className="text-link" href="/collection">
          {translate("reviewsExplore")} <span>↗</span>
        </a>
      </div>
    );
  }

  return entries.map(({ productId, review }) => {
    const product = products.find((item) => item.id === productId);
    const date =
      review.date && Number.isFinite(Date.parse(review.date))
        ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
            new Date(review.date),
          )
        : "";
    const rating = Number(review.rating);

    return (
      <article className="review-card" key={`${productId}-${review.date}-${review.name}`}>
        <div className="review-card-top">
          <span className="review-stars" aria-label={`${rating} / 5`}>
            {"★".repeat(rating)}
            <span>{"★".repeat(5 - rating)}</span>
          </span>
          <time>{date}</time>
        </div>
        <blockquote>{review.text.trim()}</blockquote>
        <div className="review-author">
          <span className="review-avatar" aria-hidden="true">
            {(review.name || "V").trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <strong>{review.name || "V&V"}</strong>
            {product && (
              <button
                className="review-product-link"
                data-action="details"
                data-id={productId}
              >
                {translate("reviewFor")}: {productText(product, "name")} ↗
              </button>
            )}
          </div>
        </div>
      </article>
    );
  });
}

function CartItems({
  items,
  getProduct,
  translate,
  productText,
  formatPrice,
  fallbackImage,
  maxCartQuantity,
}) {
  if (!items.length) {
    return (
      <div className="drawer-empty drawer-empty-action">
        <p>{translate("emptyCart")}</p>
        <a className="button" href="/collection" data-close>
          <span>{translate("continueShopping")}</span>
          <span>↗</span>
        </a>
      </div>
    );
  }

  return items.map((item) => {
    const product = getProduct(item.id);
    const remaining = Number(product.stock?.[item.size]) || 0;
    return (
      <div className="cart-line" key={`${item.id}-${item.size}`}>
        <img
          src={product.image}
          alt={productText(product, "name")}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = fallbackImage;
          }}
        />
        <div>
          <h4>{productText(product, "name")}</h4>
          <p className="cart-size">
            {translate("chooseSize")}: {item.size}
          </p>
          <span className="cart-line-price">{formatPrice(product.price)}</span>
          <div className="quantity-controls">
            <button
              data-action="quantity"
              data-id={item.id}
              data-size={item.size}
              data-delta="-1"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span>{item.quantity}</span>
            <button
              data-action="quantity"
              data-id={item.id}
              data-size={item.size}
              data-delta="1"
              aria-label="Increase quantity"
              disabled={
                product.availability_status !== "available" ||
                item.quantity >= Math.min(maxCartQuantity, remaining)
              }
            >
              +
            </button>
          </div>
        </div>
        <button
          className="remove-item"
          data-action="remove-cart"
          data-id={item.id}
          data-size={item.size}
          aria-label={translate("remove")}
        >
          ×
        </button>
      </div>
    );
  });
}

function WishlistItems({
  ids,
  getProduct,
  translate,
  productText,
  formatPrice,
  fallbackImage,
}) {
  if (!ids.length) {
    return (
      <div className="drawer-empty drawer-empty-action">
        <p>{translate("emptyWishlist")}</p>
        <a className="button" href="/collection" data-close>
          <span>{translate("continueShopping")}</span>
          <span>↗</span>
        </a>
      </div>
    );
  }

  return ids.map((id) => {
    const product = getProduct(id);
    return (
      <div className="wishlist-line" key={id}>
        <img
          src={product.image}
          alt={productText(product, "name")}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = fallbackImage;
          }}
        />
        <div>
          <h4>{productText(product, "name")}</h4>
          <p>{formatPrice(product.price)}</p>
        </div>
        <button
          className="remove-item"
          data-action="favorite"
          data-id={id}
          aria-label={translate("remove")}
        >
          ×
        </button>
        <button className="button" data-action="details" data-id={id}>
          {translate("quickView")} ↗
        </button>
      </div>
    );
  });
}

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

function LegalPage({ type, language }) {
  const document = legalDocuments[type];
  const copy = document[language] || document.ru;
  const draftLabel = language === "en"
    ? "DRAFT — complete the bracketed information and obtain legal review before publishing."
    : "ЧЕРНОВИК — заполните данные в квадратных скобках и получите юридическую проверку перед публикацией.";

  return (
    <article className="legal-page">
      <a className="text-link" href="/">← {language === "en" ? "Back to store" : "Вернуться в магазин"}</a>
      <p className="eyebrow"><span className="eyebrow-line" />VELVET & VOID · {language === "en" ? "STORE INFORMATION" : "ИНФОРМАЦИЯ МАГАЗИНА"}</p>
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
    flushSync(() => root.render(<LegalPage type={type} language={language} />));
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
