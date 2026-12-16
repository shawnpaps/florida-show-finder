# Social sharing preview

The homepage uses a static 1200 x 630 JPEG at `public/social/flhc-shows-og-v1.jpg`. Open Graph and Twitter card metadata live in `index.html`, so crawlers receive them without running the Vue app. The canonical URL is `https://www.flhcshows.com/`, matching the live apex-to-www redirect.

The artwork was made with the built-in image generation tool and exported to a 1200 x 630 JPEG at 85% quality. The original generated raster measured 1731 x 909. It uses the approved DIY hardcore flyer direction: off-white pixel lettering, a green Florida silhouette, dark photocopier texture, and the copy “Find a show. Post a show.”

After deployment, verify the public JPEG URL and homepage metadata. Preview services may retain older cards; use Meta's [Sharing Debugger](https://developers.facebook.com/tools/debug/) to request a fresh scrape. When replacing the artwork, use a new versioned filename and update both image URLs in `index.html`.

## Generation prompt

```text
Use case: ads-marketing.
Create the FINAL finished social link-preview artwork for FLHC Shows, a community board for Florida hardcore music shows. A flat graphic, not a photograph of a poster and not a browser or device mockup. Wide landscape canvas, EXACT 1200 x 630 pixels if possible, 1.90476:1 aspect ratio.
Design: a confident DIY hardcore show flyer with restrained pixel-art influence that looks professional and immediately readable as a small link preview. Near-black charcoal background (#121212) with subtle dark photocopier paper grain and a few off-white distress flecks; texture must never overwhelm the lettering. Large bold blocky slightly condensed off-white (#f0ecdf) lettering in three lines at the left: "FLORIDA" / "HARDCORE" / "SHOWS". Slightly stepped pixel-like letter edges, deliberate coherent typography, very strong hierarchy, no exaggerated glitch effects. At right, a single bold recognizable accurate silhouette of the entire US state of Florida including its panhandle, in vivid retro green (#a6e22e), with a lightly distressed screenprinted fill and subtle stepped edges. Keep the silhouette anatomically faithful to the Florida map, no generic lightning bolt shape. Composition has generous negative space and a crisp horizontal off-white hairline near the bottom separating the title from the footer.
Footer left text exactly: "Find a show. Post a show."
Footer right text exactly: "flhcshows.com"
These are the only words on the image. Precise spelling, all text clean and fully readable. Keep all lettering and the Florida silhouette at least 70 pixels from every image edge at 1200x630, inside a safe content area. Background texture may reach the edges. Balanced, visually intentional, a believable independent Florida hardcore community identity. No band names, no event dates, no show listings, no photos, no clipart musical instruments, no extra symbols or extra words, no watermark, no frame, no gradient. Opaque background.
```
