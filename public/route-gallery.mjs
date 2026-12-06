import { displayRouteRuns, routeVisible, unwrap } from './route-core.mjs';
import { ranBadge } from './route-details.mjs';

const svgNamespace = 'http://www.w3.org/2000/svg';

export function initRouteGallery({ isLight, metersPerMile, onSelect, onEdit, onDelete }) {
  const $ = id => document.getElementById(id);
  const cards = $('route-cards');
  const count = $('route-count');
  const showAll = $('show-all');
  const status = $('gallery-status');
  const empty = $('empty-routes');
  const emptyTitle = $('empty-title');
  const emptyDescription = $('empty-description');

  function thumbnail(route) {
    const coordinates = unwrap(displayRouteRuns(route).flatMap(run => run.coordinates));
    const longitudeScale = Math.max(.1, Math.cos(coordinates[0][0] * Math.PI / 180));
    const projected = coordinates.map(([lat, lng]) => [lng * longitudeScale, -lat]);
    const xs = projected.map(([x]) => x);
    const ys = projected.map(([, y]) => y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const width = Math.max(...xs) - minX;
    const height = Math.max(...ys) - minY;
    const padding = 35;
    const viewWidth = 300;
    const viewHeight = 170;
    const drawWidth = viewWidth - 2 * padding;
    const drawHeight = viewHeight - 2 * padding;
    const scale = Math.min(drawWidth / (width || .001), drawHeight / (height || .001));
    const points = projected.map(([x, y]) => [
      padding + (drawWidth - width * scale) / 2 + (x - minX) * scale,
      padding + (drawHeight - height * scale) / 2 + (y - minY) * scale,
    ]);

    const svg = document.createElementNS(svgNamespace, 'svg');
    svg.setAttribute('viewBox', `0 0 ${viewWidth} ${viewHeight}`);
    svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(svgNamespace, 'polyline');
    line.setAttribute('points', points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', route.color);
    line.setAttribute('stroke-width', '4');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-linejoin', 'round');
    if (isLight(route.color)) {
      const outline = line.cloneNode();
      outline.setAttribute('stroke', '#888');
      outline.setAttribute('stroke-width', '6');
      svg.append(outline);
    }
    svg.append(line);

    const endpoints = [[points[0], route.color]];
    if (!route.closed) endpoints.push([points.at(-1), 'white']);
    for (const [[x, y], fill] of endpoints) {
      const dot = document.createElementNS(svgNamespace, 'circle');
      dot.setAttribute('cx', x);
      dot.setAttribute('cy', y);
      dot.setAttribute('r', '5');
      dot.setAttribute('fill', fill);
      dot.setAttribute('stroke', route.color);
      dot.setAttribute('stroke-width', '2');
      svg.append(dot);
    }
    return svg;
  }

  function createCard(route, selected) {
    const article = document.createElement('article');
    article.className = selected ? 'route-card selected' : 'route-card';
    article.style.setProperty('--route', route.color);

    const ran = route.status === 'ran';
    const button = document.createElement('button');
    button.className = 'card-main';
    button.setAttribute('aria-label', `View ${route.name}${ran ? ', Ran' : ''}`);
    button.setAttribute('aria-pressed', String(selected));
    button.innerHTML = `
      <span class="card-visual"><span class="card-badge"><i></i><span>Saved route</span></span></span>
      <span class="card-content">
        <span class="card-name"></span>
        <span class="card-facts"><strong></strong> mi <span class="divider"></span><span class="card-type"></span></span>
        <span class="card-location"></span>
      </span>`;
    const visual = button.querySelector('.card-visual');
    visual.append(thumbnail(route));
    if (ran) visual.append(ranBadge());
    button.querySelector('.card-name').textContent = route.name;
    button.querySelector('.card-facts strong').textContent = (route.distance / metersPerMile).toFixed(2);
    button.querySelector('.card-type').textContent = route.closed ? 'Loop' : 'Point to point';
    const paths = route.segments.some(segment => segment.mode === 'direct') ? 'Free-drawn sections' : 'Walking paths';
    button.querySelector('.card-location').textContent = `${route.city || 'Your route'} · ${paths}`;
    button.onclick = () => onSelect(route.id);

    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const edit = document.createElement('button');
    edit.textContent = 'Edit route';
    edit.setAttribute('aria-label', `Edit ${route.name}`);
    edit.onclick = () => onEdit(route);
    const remove = document.createElement('button');
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${route.name}`);
    remove.onclick = () => onDelete(route);
    actions.append(edit, remove);
    article.append(button, actions);
    return article;
  }

  function render({ routes, selectedId, loading, libraryError, bounds, centerLongitude }) {
    const visible = routes.filter(route => routeVisible(route, bounds, centerLongitude));
    const hasRoutes = routes.length > 0;
    count.textContent = visible.length;
    showAll.hidden = visible.length === routes.length;
    if (!loading) {
      status.textContent = libraryError || (hasRoutes
        ? `${visible.length} of ${routes.length} shared routes in this area`
        : 'Saved routes appear here for both of you.');
    }

    const nextCards = document.createDocumentFragment();
    for (const route of visible) nextCards.append(createCard(route, route.id === selectedId));
    cards.replaceChildren(nextCards);

    empty.hidden = loading || !!libraryError || visible.length > 0;
    emptyTitle.textContent = hasRoutes ? 'No saved routes in this view.' : 'Your next run starts here.';
    emptyDescription.textContent = hasRoutes
      ? 'Move the map or show all routes to find your runs.'
      : 'Create a route. Every saved run is shared between you.';
  }

  return { render, thumbnail };
}
