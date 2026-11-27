# Photo Lighting Up

A private, browser-based photo enhancement website. Each uploaded photo receives its own automatic lighting adjustment, which you can fine-tune individually.

## Features

- Upload up to 20 JPEG, PNG, or WebP images by browsing or drag-and-drop
- Automatically estimate a brightness and contrast correction for each image
- Adjust brightness, contrast, and warmth independently for every photo
- Toggle between the enhanced preview and original image
- Reapply auto lighting to an individual photo at any time
- Download enhanced photos individually or together as a ZIP
- Local browser processing: images are not uploaded to a server
- Responsive layout for desktop and mobile

## Run locally

Open `index.html` in a browser, or serve this folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy with GitHub Pages

1. Open the repository's **Settings**.
2. Select **Pages** in the left sidebar.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then save.

## Privacy and processing

Automatic lighting is a lightweight image-analysis adjustment, not a cloud AI service. Your image brightness is analyzed in your browser, then brightness, contrast, and warmth adjustments are applied locally with the Canvas API. Images never leave your device.
