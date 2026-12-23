import React from "react";

export default function FavoriteButton({ productId, favorite, translate }) {
  return (
    <button
      className={`favorite-button${favorite ? " active" : ""}`}
      data-action="favorite"
      data-id={productId}
      aria-label={translate("favoritesOnly")}
      aria-pressed={favorite}
    >
      {favorite ? "♥" : "♡"}
    </button>
  );
}
