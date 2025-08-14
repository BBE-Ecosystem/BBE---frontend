# BBE Frontend (GitHub Pages Ready)

1) Create a new GitHub repo, e.g. `BBE-frontend`.
2) Upload the files in this `frontend/` folder.
3) In `index.html`, set `API_BASE` to your backend URL (Render/Railway). Example:
```
<script>
  window.__CONFIG__ = { API_BASE: 'https://bbe-backend.onrender.com', TOKEN:'BBE' };
</script>
```
4) Enable GitHub Pages (Settings → Pages → Deploy from branch → `main` → `/root`). Copy the URL.
5) In BotFather:
   - `/setdomain` → your GitHub Pages domain (e.g., `https://yourusername.github.io`)
   - `/setmenubutton` → set a web app button if you like (optional)

Open your bot and tap “Open BaseBridge Miner”.
