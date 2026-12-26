import React from "react";
import ProductImage from "./ProductImage.jsx";
import ProductFlag from "./ProductFlag.jsx";
import FavoriteButton from "./FavoriteButton.jsx";
import SizeButton from "./SizeButton.jsx";

function ProductQuickViewButton({ productId, translate }) {
  return (
    <button
      className="quick-add"
      data-action="details"
      data-id={productId}
      type="button"
    >
      {translate("quickView")} <span>↗</span>
    </button>
  );
}

function ProductMedia({
  product,
  name,
  favorite,
  translate,
  fallbackImage,
}) {
  return (
    <div className="product-image-wrap">
      <ProductImage
        src={product.image}
        alt={name}
        fallbackImage={fallbackImage}
      />
      <ProductFlag badge={product.badge} translate={translate} />
      <FavoriteButton
        productId={product.id}
        favorite={favorite}
        translate={translate}
      />
      <ProductQuickViewButton productId={product.id} translate={translate} />
    </div>
  );
}

function ProductCategory({ category, translate }) {
  return (
    <span className="product-category">{translate(category)}</span>
  );
}

function ProductPrice({ price, formatPrice }) {
  return <span className="product-price">{formatPrice(price)}</span>;
}

function ProductAvailability({ status, inventoryText }) {
  const availability = status || "unavailable";
  return (
    <span
      className={`product-availability product-availability-${availability}`}
      data-status={availability}
    >
      {inventoryText(availability)}
    </span>
  );
}

function ProductSizePicker({
  product,
  name,
  sizes,
  cart,
  available,
  maxCartQuantity,
  translate,
}) {
  return (
    <div className="card-size-picker">
      <span>{translate("chooseSize")}</span>
      <div className="card-size-options">
        {sizes.map((size) => {
          const quantity =
            cart.find(
              (item) => item.id === product.id && item.size === size,
            )?.quantity || 0;
          const remaining = product.inventory_tracked === false
            ? maxCartQuantity
            : Number(product.stock?.[size]) || 0;

          return (
            <SizeButton
              key={size}
              productId={product.id}
              name={name}
              size={size}
              quantity={quantity}
              remaining={remaining}
              available={available}
              maxCartQuantity={maxCartQuantity}
              translate={translate}
            />
          );
        })}
      </div>
    </div>
  );
}

function ProductRating({ rating, reviews }) {
  const score = Number(rating || 0);
  const reviewCount = Number(reviews || 0);
  return (
    <div className="product-meta">
      <span
        className="product-rating"
        aria-label={`${score.toFixed(1)} out of 5, ${reviewCount} reviews`}
      >
        ★ {score.toFixed(1)}{" "}
        <span style={{ color: "var(--soft)" }}>({reviewCount})</span>
      </span>
    </div>
  );
}

function ProductInfo({
  product,
  name,
  cart,
  sizes,
  available,
  maxCartQuantity,
  translate,
  formatPrice,
  inventoryText,
}) {
  return (
    <div className="product-info">
      <ProductCategory category={product.category} translate={translate} />
      <h3 className="product-name">
        <a href={`/product/${encodeURIComponent(product.id)}`}>{name}</a>
      </h3>
      <ProductPrice price={product.price} formatPrice={formatPrice} />
      <ProductAvailability
        status={product.availability_status}
        inventoryText={inventoryText}
      />
      <ProductSizePicker
        product={product}
        name={name}
        sizes={sizes}
        cart={cart}
        available={available}
        maxCartQuantity={maxCartQuantity}
        translate={translate}
      />
      <ProductRating rating={product.rating} reviews={product.reviews} />
    </div>
  );
}

export default function ProductCard({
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
  const available = product.availability_status === "available";

  return (
    <article
      className="product-card"
      style={{ animationDelay: `${Math.min(index * 45, 250)}ms` }}
      data-product-id={product.id}
    >
      <ProductMedia
        product={product}
        name={name}
        favorite={favorite}
        translate={translate}
        fallbackImage={fallbackImage}
      />
      <ProductInfo
        product={product}
        name={name}
        cart={cart}
        sizes={sizes}
        available={available}
        maxCartQuantity={maxCartQuantity}
        translate={translate}
        formatPrice={formatPrice}
        inventoryText={inventoryText}
      />
    </article>
  );
}
