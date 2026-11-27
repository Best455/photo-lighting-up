# Photo Lighting Up

A private, browser-based photo enhancement website for brightening and warming multiple images at once.

## Features

- Multi-image upload by browsing or dragging and dropping
- Live brightness, contrast, and warmth controls
- Individual photo downloads
- Download every enhanced image as a ZIP document
- Fully client-side processing: images never leave the device
- Responsive layout for desktop and mobile

## Run locally

Open `index.html` directly in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy with GitHub Pages

1. Open the repository's **Settings**.
2. Select **Pages** in the left sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then save.

## Privacy

Photo processing happens locally using the browser Canvas API. No uploaded image is sent to a server.
