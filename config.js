// Site settings. Normally you don't need to change anything here:
// the repository is detected automatically from the GitHub Pages address
// (https://<owner>.github.io/<repo>/).
// Fill these in only if you use a custom domain.
const SITE_CONFIG = {
  owner: "",      // e.g. "my-college"
  repo: "",       // e.g. "faculty"
  branch: "main", // branch that GitHub Pages publishes from
  folder: "faculty" // folder in the repository where profiles are saved
};

(function detectRepo() {
  if (SITE_CONFIG.owner && SITE_CONFIG.repo) return;
  const host = location.hostname;
  if (!host.endsWith(".github.io")) return;
  SITE_CONFIG.owner = host.split(".")[0];
  SITE_CONFIG.repo = location.pathname.split("/").filter(Boolean)[0] || host;
  if (SITE_CONFIG.repo.endsWith(".html")) SITE_CONFIG.repo = host;
})();
