import React from "react";

export default function Stars({ rating }) {
  const score = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <span className="review-stars" aria-label={`${score} / 5`}>
      {"★".repeat(score)}
      <span>{"★".repeat(5 - score)}</span>
    </span>
  );
}
