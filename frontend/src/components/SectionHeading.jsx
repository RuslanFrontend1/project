import React from "react";
import Eyebrow from "./Eyebrow.jsx";

export default function SectionHeading({ eyebrow, titlePrefix, titleAccent, note }) {
  return (
    <div className="section-heading">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2>
          {titlePrefix}
          <br />
          <em>{titleAccent}</em>
        </h2>
      </div>
      {note && <p className="section-note">{note}</p>}
    </div>
  );
}
