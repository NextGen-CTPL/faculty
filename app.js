// Home page: shows every profile listed in faculty/index.json
const grid = document.getElementById("grid");
const statusEl = document.getElementById("status");
const search = document.getElementById("search");
const dialog = document.getElementById("profile");
let faculty = [];

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function safePhoto(src) {
  return typeof src === "string" && src.startsWith(SITE_CONFIG.folder + "/") ? src : "";
}

function initials(name) {
  return name.replace(/^(dr|prof)\.?\s+/i, "").split(/\s+/).map(w => w[0] || "").slice(0, 2).join("").toUpperCase();
}

function avatar(person, cls = "avatar") {
  const box = el("div", cls);
  const src = safePhoto(person.photo);
  if (src) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = `Photo of ${person.name}`;
    img.loading = "lazy";
    img.onerror = () => { box.textContent = initials(person.name); };
    box.appendChild(img);
  } else {
    box.textContent = initials(person.name);
  }
  return box;
}

const roleLine = p => [p.designation, p.department].filter(Boolean).join(" · ");

function render(list) {
  grid.replaceChildren();
  statusEl.textContent = list.length ? "" : (faculty.length ? "No faculty match your search." : "No profiles yet — click “Add / update profile” to add the first one.");
  for (const p of list) {
    const card = el("button", "card");
    card.type = "button";
    card.appendChild(avatar(p));
    card.appendChild(el("h2", "", p.name));
    card.appendChild(el("p", "role", roleLine(p)));
    if (p.degrees && p.degrees[0]) card.appendChild(el("p", "deg", p.degrees[0]));
    card.addEventListener("click", () => openProfile(p));
    grid.appendChild(card);
  }
}

function fillList(listId, headingId, items) {
  items = items || [];
  document.getElementById(listId).replaceChildren(...items.map(t => el("li", "", t)));
  document.getElementById(headingId).hidden = !items.length;
}

function openProfile(p) {
  const photo = avatar(p, "avatar large");
  photo.id = "p-photo";
  document.getElementById("p-photo").replaceWith(photo);
  document.getElementById("p-name").textContent = p.name;
  document.getElementById("p-role").textContent = roleLine(p);
  document.getElementById("p-intro").textContent = p.intro || "";
  fillList("p-degrees", "p-deg-h", p.degrees);
  fillList("p-experience", "p-exp-h", p.experience);
  dialog.showModal();
}

dialog.querySelector(".close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });

search.addEventListener("input", () => {
  const q = search.value.trim().toLowerCase();
  render(!q ? faculty : faculty.filter(p =>
    [p.name, p.designation, p.department, ...(p.degrees || [])].join(" ").toLowerCase().includes(q)));
});

fetch(`${SITE_CONFIG.folder}/index.json`, { cache: "no-store" })
  .then(r => r.status === 404 ? [] : r.json())
  .then(data => { faculty = Array.isArray(data) ? data : []; render(faculty); })
  .catch(() => { statusEl.textContent = "Could not load faculty data."; });
