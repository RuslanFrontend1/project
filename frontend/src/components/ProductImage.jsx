import React from "react";

export default function ProductImage({
  src,
  alt,
  fallbackImage,
  loading = "lazy",
}) {
  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onError={(event) => {
        event.currentTarget.onerror = null;
        event.currentTarget.src = fallbackImage;
      }}
    />
  );
}
