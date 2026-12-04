# Faculty Website (hosted on GitHub)

A simple faculty website with two pages:

- **index.html**: shows all faculty as cards, with search. Click a card to see the full profile.
- **add.html**: a form where faculty enter their **name, designation, department, degrees, experience, brief profile and photo**.

When a faculty member clicks **Save profile**, the details are saved directly into this GitHub repository:

```
faculty/
├── index.json               ← list of everyone (used by the home page)
├── dr-ananya-rao/
│   ├── profile.json         ← her details
│   └── photo.jpg            ← her photo
└── prof-kavita-iyer/
    ├── profile.json
    └── photo.jpg
```

No server or database is needed. GitHub stores the files and GitHub Pages hosts the site for free.

---

## Setup (one time, about 10 minutes)

### 1. Create the repository
1. On github.com, click **+ → New repository**.
2. Give it a name, for example `faculty`, and make it **Public**. Click **Create repository**.
3. Click **uploading an existing file**, drag in all the files and folders from this zip, then click **Commit changes**.

### 2. Turn on the website
1. In the repository, go to **Settings → Pages**.
2. Under **Source**, choose **Deploy from a branch**. Select branch **main** and folder **/ (root)**, then click **Save**.
3. After 1–2 minutes your site is live at
   `https://<your-github-username>.github.io/<repo-name>/`

### 3. Create the access key that lets the form save to GitHub
1. Click your profile picture (top right), then go to **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Set **Token name** to `faculty website`, and set **Expiration** to whatever date you prefer.
3. Under **Repository access**, choose **Only select repositories** and pick your faculty repository.
4. Under **Permissions → Repository permissions → Contents**, choose **Read and write**.
5. Click **Generate token** and copy it. It starts with `github_pat_`.
6. Share this key with your faculty, for example by email or a WhatsApp group. They paste it into the **Access key** box once, and their browser remembers it.

> **Important:** the key can only change files in this one repository, but anyone who has it can do that. Share it only with faculty. Never put it in the website's code. If it leaks, delete it on GitHub and create a new one. Every change is recorded in the repository's history, so you can always undo it.

### 4. Personalise
- In `index.html`, replace **Your College Name**.
- Delete the sample profile: remove the `faculty/dr-ananya-rao` folder and its entry in `faculty/index.json`. Leaving `[]` in that file is fine.

---

## How faculty use it
1. Open the website and click **+ Add / update profile**.
2. Fill in the form, choose a photo, enter the access key (first time only), and click **Save profile**.
3. The profile appears on the home page within 1–2 minutes.

**To update a profile:** type the same name. The form fills in the existing details automatically. Change anything, then save.

## Admin tasks
- **Edit someone's details:** edit `faculty/index.json` on GitHub. That file is what the website displays.
- **Remove someone:** delete their entry from `faculty/index.json`, and optionally delete their folder.
- **Custom domain:** if the site isn't on `*.github.io`, fill in `owner` and `repo` in `config.js`.
- **A different branch or folder name:** change `branch` or `folder` in `config.js`.
