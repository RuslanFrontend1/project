import React from "react";

export default function DrawerEmptyState({ message, actionLabel }) {
  return (
    <div className="drawer-empty drawer-empty-action">
      <p>{message}</p>
      <a className="button" href="/collection" data-close>
        <span>{actionLabel}</span>
        <span>↗</span>
      </a>
    </div>
  );
}
