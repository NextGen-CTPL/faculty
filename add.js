// Saves a faculty profile straight into the GitHub repository:
//   faculty/<name>/photo.jpg     – the photo
//   faculty/<name>/profile.json  – the details
//   faculty/index.json           – list used by the home page
const API = "https://api.github.com";
const KEY_STORE = "faculty-site-access-key";
const $ = id => document.getElementById(id);
let photoBlob = null;

// Remember the access key on this device
try {
  const saved = localStorage.getItem(KEY_STORE);
  if (saved) $("token").value = saved; else $("key-box").open = true;
} catch { $("key-box").open = true; }

function say(text, kind = "") { $("msg").textContent = text; $("msg").className = "msg " + kind; }

function slugify(name) {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "faculty";
}
const lines = t => t.split("\n").map(s => s.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);

// When an existing faculty member types their name, fill in their current details
$("name").addEventListener("change", async () => {
  const slug = slugify($("name").value.trim());
  try {
    const list = await (await fetch(`${SITE_CONFIG.folder}/index.json`, { cache: "no-store" })).json();
    const p = list.find(x => x.slug === slug);
    if (!p) return;
    $("designation").value = p.designation || "";
    $("department").value = p.department || "";
    $("degrees").value = (p.degrees || []).join("\n");
    $("experience").value = (p.experience || []).join("\n");
    $("intro").value = p.intro || "";
    if (p.photo && !photoBlob) {
      const im = document.createElement("img");
      im.src = p.photo; im.alt = "Current photo";
      $("preview").replaceChildren(im);
    }
    say("We found your existing profile and filled it in. Edit anything and save.", "ok");
  } catch {}
});

// Resize the photo to max 600px and convert to JPEG
$("photo").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 600 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    photoBlob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.85));
    const url = URL.createObjectURL(photoBlob);
    $("preview").innerHTML = "";
    const im = document.createElement("img");
    im.src = url; im.alt = "Photo preview";
    $("preview").appendChild(im);
  } catch {
    photoBlob = null;
    say("That file could not be read as an image. Please choose a JPG or PNG.", "error");
  }
});

const blobToBase64 = blob => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result.split(",")[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});
const textToBase64 = text => {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin);
};
const base64ToText = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), c => c.charCodeAt(0)));

async function gh(token, method, path, body) {
  const { owner, repo } = SITE_CONFIG;
  const res = await fetch(`${API}/repos/${owner}/${repo}/contents/${path}`
    + (method === "GET" ? `?ref=${encodeURIComponent(SITE_CONFIG.branch)}` : ""), {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (method === "GET" && res.status === 404) return null;
  if (!res.ok) {
    const err = new Error(`GitHub said ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// Create or overwrite one file in the repository
async function putFile(token, path, base64, message) {
  const existing = await gh(token, "GET", path);
  return gh(token, "PUT", path, {
    message, content: base64, branch: SITE_CONFIG.branch,
    ...(existing ? { sha: existing.sha } : {})
  });
}

async function updateIndex(token, entry, attempt = 1) {
  const path = `${SITE_CONFIG.folder}/index.json`;
  const existing = await gh(token, "GET", path);
  let list = [];
  if (existing) { try { list = JSON.parse(base64ToText(existing.content)); } catch { list = []; } }
  list = list.filter(p => p.slug !== entry.slug).concat(entry)
    .sort((a, b) => a.name.replace(/^(dr|prof)\.?\s+/i, "").localeCompare(b.name.replace(/^(dr|prof)\.?\s+/i, "")));
  try {
    await gh(token, "PUT", path, {
      message: `Update faculty list (${entry.name})`,
      content: textToBase64(JSON.stringify(list, null, 2) + "\n"),
      branch: SITE_CONFIG.branch,
      ...(existing ? { sha: existing.sha } : {})
    });
  } catch (e) {
    // Someone else saved at the same moment: re-read and try again
    if ((e.status === 409 || e.status === 422) && attempt < 3) return updateIndex(token, entry, attempt + 1);
    throw e;
  }
}

$("form").addEventListener("submit", async e => {
  e.preventDefault();
  const name = $("name").value.trim().replace(/\s+/g, " ");
  const intro = $("intro").value.trim();
  const token = $("token").value.trim();
  if (!name || !intro) return say("Please fill in your name and brief profile.", "error");
  if (!token) { $("key-box").open = true; return say("Please enter the access key.", "error"); }
  if (!SITE_CONFIG.owner || !SITE_CONFIG.repo) return say("The site's repository is not set. Ask the administrator to fill in config.js.", "error");

  const slug = slugify(name);
  const dir = `${SITE_CONFIG.folder}/${slug}`;
  $("submit").disabled = true;

  try {
    let photo = "";
    if (photoBlob) {
      say("Uploading photo…");
      await putFile(token, `${dir}/photo.jpg`, await blobToBase64(photoBlob), `Photo for ${name}`);
      photo = `${dir}/photo.jpg?v=${Date.now()}`;
    } else {
      // Keep the earlier photo if this person already has one
      const old = await gh(token, "GET", `${dir}/photo.jpg`);
      if (old) photo = `${dir}/photo.jpg?v=${Date.now()}`;
    }

    const profile = {
      slug, name,
      designation: $("designation").value.trim(),
      department: $("department").value.trim(),
      degrees: lines($("degrees").value),
      experience: lines($("experience").value),
      intro, photo,
      updated: new Date().toISOString().slice(0, 10)
    };

    say("Saving profile…");
    await putFile(token, `${dir}/profile.json`, textToBase64(JSON.stringify(profile, null, 2) + "\n"), `Profile for ${name}`);
    say("Updating faculty list…");
    await updateIndex(token, profile);

    try { localStorage.setItem(KEY_STORE, token); } catch {}
    say(`Saved! Your profile will appear on the faculty page in 1–2 minutes.`, "ok");
    $("form").reset();
    $("preview").textContent = "?";
    photoBlob = null;
    try { $("token").value = localStorage.getItem(KEY_STORE) || ""; } catch {}
  } catch (err) {
    const help = err.status === 401 ? "The access key is wrong or has expired."
      : err.status === 403 || err.status === 404 ? "The access key doesn't have permission to save to this repository."
      : "Something went wrong. Please try again.";
    say(`${help} (${err.message})`, "error");
  } finally {
    $("submit").disabled = false;
  }
});
