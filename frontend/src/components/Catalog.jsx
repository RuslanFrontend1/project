import React from "react";
import ProductCard from "./ProductCard.jsx";

export default function Catalog({ products, ...props }) {
  return products.map((product, index) => (
    <ProductCard
      key={product.id}
      product={product}
      index={index}
      {...props}
    />
  ));
}
