const content = {
  ru: ["ДЕТАЛИ И МАТЕРИАЛЫ", "Тактильная сторона", "Плетение ткани", "Вязаная фактура", "Стежки и отделка"],
  en: ["DETAILS & MATERIALS", "A tactile perspective", "Woven fabrics", "Knit texture", "Stitching and finish"],
  kg: ["ДЕТАЛДАР ЖАНА МАТЕРИАЛДАР", "Кездеменин дүйнөсү", "Кездеменин өрүлүшү", "Трикотаждын түзүлүшү", "Тигиш жана жасалга"],
  kz: ["БӨЛШЕКТЕР МЕН МАТЕРИАЛДАР", "Матаның құрылымы", "Матаның тоқылуы", "Трикотаж құрылымы", "Тігіс пен әрлеу"],
};

export function mountMaterialGallery() {
  const anchor = document.querySelector(".manifesto");
  if (!anchor) return;
  const section = document.createElement("section");
  section.className = "section-wrap material-gallery";
  section.setAttribute("aria-labelledby", "material-gallery-title");
  const photos = [
    ["neutral-fabrics", "https://unsplash.com/photos/NA_lOSxbQHY", "Óscar Salgado"],
    ["knit-texture", "https://unsplash.com/photos/YouWp12gBCQ", "engin akyurt"],
    ["sewing-detail", "https://unsplash.com/photos/ALpGe_m9eXE", "Vitaly Gariev"],
  ];
  section.innerHTML = `<div class="section-heading"><div><p class="eyebrow"><span class="eyebrow-line"></span><span></span></p><h2 id="material-gallery-title"></h2></div></div><div class="material-grid">${photos.map(([file, link, author]) =>
    `<figure><img src="/images/${file}.jpg" alt="" width="1200" height="900" loading="lazy" decoding="async"><figcaption><span></span><a href="${link}" target="_blank" rel="noopener noreferrer">${author} · Unsplash</a></figcaption></figure>`).join("")}</div>`;
  anchor.after(section);
  const translate = language => {
    const copy = content[language] || content.ru;
    section.querySelector(".eyebrow span:last-child").textContent = copy[0];
    section.querySelector("h2").textContent = copy[1];
    section.querySelectorAll("figcaption span").forEach((node, i) => node.textContent = copy[i + 2]);
  };
  let language = "ru";
  try { language = JSON.parse(localStorage.getItem("vv-language-v1") || '"ru"'); } catch {}
  translate(language);
  window.addEventListener("vv:language-change", event => translate(event.detail?.language));
}
