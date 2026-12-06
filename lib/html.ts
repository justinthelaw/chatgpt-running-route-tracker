import { siteConfig } from '../public/site-config.mjs';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fafafa">
<meta name="description" content="${escapeHtml(siteConfig.description)}">
<title>${escapeHtml(siteConfig.title)}</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/vendor/leaflet.css"><link rel="stylesheet" href="/map.css">
<script defer src="/vendor/leaflet.js"></script><script type="module" src="/map.mjs"></script>
</head><body>
<main class="shell">
<header class="header">
  <h1><span>${escapeHtml(siteConfig.headingPrefix)}</span>${escapeHtml(siteConfig.heading)}</h1>
  <div class="place-heading"><span class="eyebrow">On the map</span><span id="map-city">Finding your location…</span></div>
</header>
<section class="map-box" aria-label="Running route planner">
 <div class="map-stage">
  <div id="map" role="region" aria-label="Worldwide running route map" tabindex="0"></div>
  <div class="search-wrap">
   <form id="search-form" role="search" class="search-bar">
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
    <input id="place-search" type="search" placeholder="Search a city, park, or address" aria-label="Search places worldwide" autocomplete="off" maxlength="160">
    <button id="search-submit" type="submit" aria-label="Search">↵</button>
   </form>
   <div id="search-results" class="search-results" aria-label="Search results" hidden></div>
  </div>
  <div id="toast" class="toast" role="status" hidden></div>
  <div id="map-tile-error" class="tile-error" role="status" hidden>Street map unavailable. Check your connection.</div>
  <div class="map-tools" role="group" aria-label="Map controls">
   <button id="my-location" class="icon-button" aria-label="Center on my location" title="My location"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></svg></button>
   <button id="fit-routes" class="icon-button" aria-label="Fit nearby routes within 10 miles" title="Nearby routes · up to 10 miles"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
   <div class="zoom-buttons"><button id="zoom-in" aria-label="Zoom in">+</button><button id="zoom-out" aria-label="Zoom out">−</button></div>
  </div>
  <div class="map-bottom">
   <div class="map-create-actions"><button id="new-route" class="button primary"><span aria-hidden="true">＋</span> New route</button><button id="landmarks-open" class="button"><span class="landmark-button-dot" aria-hidden="true"></span>Landmarks</button></div>
   <div id="landmark-placement" class="landmark-placement" hidden><span>Tap the map to place the landmark.</span><div><button id="landmark-use-center" class="button">Use map center</button><button id="landmark-cancel-placement" class="button subtle">Cancel</button></div></div>
   <div id="draw-tip" class="draw-tip" hidden>Tap the map to place your start</div>
   <button id="center-point" class="button" hidden aria-label="Add the point at the map center">＋ Add center point</button>
  </div>
  <div id="center-crosshair" class="center-crosshair" aria-hidden="true" hidden></div>
 </div>
 <section id="editor" class="editor" aria-label="Route editor" hidden>
  <div class="editor-heading">
   <button id="route-color" class="color-trigger" aria-label="Choose route color" title="Choose route color"><span id="color-preview"></span></button>
   <input id="route-name" class="route-name" aria-label="Route name" placeholder="Name this route" maxlength="80">
   <div class="route-distance"><strong id="draft-distance">0.00</strong><span>mi</span></div>
  </div>
  <div class="editor-meta"><span id="draft-status" role="status">Tap the map to begin.</span><span id="route-kind">Start → End</span></div>
  <div class="editor-actions">
   <div class="draw-mode" role="group" aria-label="Routing mode"><button id="mode-walking" aria-pressed="true">Follow paths</button><button id="mode-direct" aria-pressed="false">Free draw</button></div>
   <div class="editing-tools"><button id="undo" class="button subtle" disabled>↶ Undo</button><button id="close-loop" class="button subtle" disabled>Close loop</button></div>
   <div class="save-actions"><button id="cancel-edit" class="button subtle">Cancel</button><button id="save-copy" class="button" hidden>Save a copy</button><button id="save-route" class="button primary" disabled>Save route</button></div>
  </div>
 </section>
</section>
<section class="route-gallery" aria-labelledby="routes-heading">
 <div class="gallery-heading"><div><h2 id="routes-heading">Routes in view <span id="route-count">0</span></h2><p id="gallery-status" role="status">Loading your shared routes…</p></div><div class="gallery-tools"><button id="show-all" class="text-button" hidden>Show all routes</button><button id="refresh-routes" class="icon-button flat" aria-label="Refresh shared routes" title="Refresh routes">↻</button></div></div>
 <div id="route-cards" class="route-cards"></div>
 <div id="empty-routes" class="empty-routes" hidden><svg viewBox="0 0 60 44" fill="none" aria-hidden="true"><path d="M9 33C9 15 29 35 30 17S50 8 50 8" stroke="#b4b4b4" stroke-width="2" stroke-dasharray="4 4"/><circle cx="9" cy="33" r="5" fill="#262626"/><circle cx="50" cy="8" r="5" stroke="#262626" stroke-width="2" fill="white"/></svg><div><strong id="empty-title">Your next run starts here.</strong><p id="empty-description">Create a route. Every saved run is shared between you.</p></div><button id="empty-new-route" class="button">＋ New route</button></div>
</section>
</main>
<dialog id="route-dialog" class="route-dialog" aria-labelledby="route-detail-title">
 <div class="dialog-heading"><h2 id="route-detail-title">Route</h2><button id="route-detail-close" class="icon-button flat" aria-label="Close route">×</button></div>
 <div id="route-detail-preview" class="card-visual route-detail-preview"></div>
 <p id="route-detail-facts" class="route-detail-facts"></p>
 <div id="route-status-control" class="route-status-control" role="group" aria-label="Run status">
  <button id="route-to-run" type="button" aria-pressed="true">To Run</button><button id="route-ran" type="button" aria-pressed="false"><span aria-hidden="true">✓</span> Ran</button>
 </div>
 <p id="route-status-message" class="route-status-message" role="status" aria-live="polite"></p>
 <div class="route-detail-actions"><button id="route-detail-edit" class="button subtle">Edit route</button><button id="route-detail-view" class="button primary">View on map</button></div>
</dialog>
<dialog id="color-dialog" class="color-dialog" aria-labelledby="color-title">
 <div class="dialog-heading"><h2 id="color-title">Route color</h2><button id="close-color" class="icon-button flat" aria-label="Close color picker">×</button></div>
 <div id="color-wheel" class="color-wheel" role="slider" tabindex="0" aria-label="Color hue. Arrow keys change hue; up and down change saturation." aria-valuemin="0" aria-valuemax="359" aria-valuenow="210"><span id="wheel-cursor"></span></div>
 <label class="brightness-label" for="color-brightness">Brightness</label><input id="color-brightness" type="range" min="0" max="100" value="85">
 <div id="color-swatches" class="color-swatches" role="group" aria-label="Quick colors"></div>
 <div class="hex-row"><span id="chosen-color"></span><label for="color-hex" class="sr-only">Hex color</label><input id="color-hex" type="text" pattern="#[0-9a-fA-F]{6}" maxlength="7" value="#426bcb"><button id="apply-color" class="button primary">Done</button></div>
</dialog>
<dialog id="landmark-dialog" class="landmark-dialog" aria-labelledby="landmark-title">
 <div class="dialog-heading"><h2 id="landmark-title">Shared landmarks</h2><button id="landmark-close" class="icon-button flat" aria-label="Close landmarks">×</button></div>
 <p id="landmark-error" class="landmark-error" role="status" hidden></p>
 <div id="landmark-list-view"><ul id="landmark-list" class="landmark-list"></ul><button id="landmark-add" class="button primary">＋ Add landmark</button></div>
 <form id="landmark-form" hidden>
  <label for="landmark-name">Name</label><input id="landmark-name" type="text" placeholder="Hotel, coffee stop, trailhead…" maxlength="80" required autocomplete="off">
  <div class="landmark-color-row"><span>Color</span><button id="landmark-color" class="color-trigger" type="button" aria-label="Choose landmark color" title="Choose landmark color"><span></span></button></div>
  <p id="landmark-coordinates" class="landmark-coordinates"></p>
  <div class="landmark-form-tools"><button id="landmark-move" class="button" type="button">Move pin</button><button id="landmark-remove" class="button subtle" type="button">Remove</button></div>
  <div class="landmark-form-actions"><button id="landmark-back" class="button subtle" type="button">Cancel</button><button id="landmark-save" class="button primary" type="submit">Save landmark</button></div>
 </form>
</dialog>
<noscript><p class="noscript">Enable JavaScript to draw and save running routes.</p></noscript>
</body></html>`;
