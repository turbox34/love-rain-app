# LoveCraft — Custom 3D Animation & QR Gift Card Generator

Self-hosted & Netlify-ready web application for generating personalized 3D WebGL greeting animations, multi-color QR codes, password-protected gift experiences, and printable PNG gift cards.

## Option 1: Deploy to Netlify (Free, Public HTTPS for Phone QR Scanning)

This project includes `netlify.toml` and `netlify/functions/api.mjs` using **Netlify Functions + Netlify Blobs** (`@netlify/blobs`), so uploaded images, generated animations, and QR codes persist online without a separate database.

### Steps to Deploy via GitHub + Netlify (Recommended)
1. Push the `love-rain-app` folder contents to a GitHub repository.
2. In Netlify Dashboard: **Add new site → Import an existing project → GitHub** and select your repo.
3. Build settings are auto-detected from `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `public`
   - **Functions directory:** `netlify/functions`
4. *(Recommended)* In Netlify **Site configuration → Environment variables**, set:
   - `ADMIN_PASSWORD` = your chosen strong admin password (default is `admin1234` if unset)
   - `BRAND_NAME` = your brand name (e.g. `LoveCraft`)
   - `TOKEN_SECRET` = any random long secret string
5. Deploy! Open `https://your-site.netlify.app/`, create an animation, and scan the QR code from any phone anywhere.

### Steps to Deploy via Netlify CLI (Directly from PC)
```bash
cd love-rain-app
npm install
npm run build
npx netlify-cli login
npx netlify-cli deploy --prod
```

## Option 2: Run Locally on Your PC
```bash
cd love-rain-app
npm install
npm run build
npm start
```
Then open `http://localhost:3000`.
- **Default Admin Password:** `admin1234` (changeable via `⚙️ Settings` or `ADMIN_PASSWORD` env var).
