import { POLITIES, POLITY_IDS } from './data/polities.js';
import { BUILDINGS, KINDS, SPECIALTIES, CATEGORY_NAMES, buildingName, siteIncome } from './data/buildings.js';
import { CLAIM_COST } from './game.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(game, renderer, camera, getShare) {
    this.game = game;
    this.renderer = renderer;
    this.cam = camera;
    this.getShare = getShare;

    const select = $('polity');
    select.innerHTML = POLITY_IDS.map((id) => `<option value="${id}">${POLITIES[id].short}</option>`).join('');
    select.value = game.player;
    select.addEventListener('change', () => game.setPlayer(select.value));

    $('endTurn').addEventListener('click', () => game.endTurn());

    document.querySelectorAll('[data-layer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const layer = btn.dataset.layer;
        renderer.layers[layer] = !renderer.layers[layer];
        btn.setAttribute('aria-pressed', String(renderer.layers[layer]));
        renderer.requestDraw();
      });
    });

    $('panel').addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const { action, id, index } = el.dataset;
      if (action === 'close') game.select(null);
      else if (action === 'build') game.build(id, game.selected);
      else if (action === 'claim') game.claim(game.selected);
      else if (action === 'goto') this.goTo(Number(index));
    });
  }

  goTo(index) {
    const site = this.game.sites[index];
    this.cam.focus(site.x, site.y, 40);
    this.game.select(index); // la carte se recale ensuite pour garder le lieu visible
  }

  update() {
    const g = this.game;
    const p = g.player;
    $('polity').value = p;
    $('year').textContent = `An ${g.year}`;
    $('gold').textContent = `${g.treasury[p]} or`;
    const inc = g.incomeOf(p);
    $('income').textContent = `${inc >= 0 ? '+' : ''}${inc}/tour`;
    $('income').className = inc >= 0 ? 'pos' : 'neg';
    $('share').textContent = `${Math.round(this.getShare(p) * 100)} % du territoire`;
    $('count').textContent = `${g.countOwned(p)} lieux`;
    $('dot').style.background = POLITIES[p].css;
    $('endTurn').textContent = `Fin du tour · ${g.year}`;
    this.renderPanel();
  }

  renderPanel() {
    const g = this.game;
    const panel = $('panel');
    if (g.selected == null) { panel.hidden = true; return; }
    const site = g.sites[g.selected];
    const b = BUILDINGS[site.building];
    const owner = site.owner ? POLITIES[site.owner] : null;
    const kind = KINDS[site.kind];

    const facts = [];
    if (b.cat) facts.push(CATEGORY_NAMES[b.cat]);
    const inc = siteIncome(site);
    facts.push(`Revenu ${inc >= 0 ? '+' : ''}${inc}`);
    if (b.defense) facts.push(`Défense ${b.defense}`);
    if (site.spec) facts.push(`Spécialité : ${SPECIALTIES[site.spec].name}`);
    if (site.coastal) facts.push('Côtier');

    const neighbors = g.neighbors(site.index)
      .sort((a, b2) => a.len - b2.len)
      .map((n) => `<button class="link" data-action="goto" data-index="${n.site.index}">${n.site.name}<small>${n.kind === 'sea' ? '⛵' : ''} ${n.len.toFixed(1)}°</small></button>`)
      .join('');

    let actions = '';
    if (site.owner === g.player) {
      const options = g.options(site);
      actions = options.length
        ? options.map((o) => `<button class="act" data-action="build" data-id="${o.id}" ${g.canAfford(o.cost) ? '' : 'disabled'}>
            <span>${buildingName(site, o.id)}</span><span class="cost">${o.cost} or</span></button>`).join('')
        : '<p class="hint">Rien de plus à construire ici.</p>';
    } else if (!site.owner) {
      actions = g.canClaim(site)
        ? `<button class="act primary" data-action="claim" ${g.canAfford(CLAIM_COST) ? '' : 'disabled'}>
             <span>Revendiquer ce lieu</span><span class="cost">${CLAIM_COST} or</span></button>`
        : '<p class="hint">Pour le revendiquer, il faut une route depuis l’un de tes lieux.</p>';
    } else {
      actions = `<p class="hint">Territoire de ${owner.short}.</p>`;
    }

    panel.hidden = false;
    panel.innerHTML = `
      <div class="head">
        <div>
          <h2>${site.name}</h2>
          <p class="sub">${[kind.name, buildingName(site)].filter((v, i, a) => a.indexOf(v) === i).join(' · ')}</p>
        </div>
        <button class="close" data-action="close" aria-label="Fermer">×</button>
      </div>
      <p class="owner"><i style="background:${owner ? owner.css : '#8d8577'}"></i>${owner ? owner.name : 'Territoire libre'}</p>
      <p class="facts">${facts.join(' · ')}</p>
      <div class="actions">${actions}</div>
      <details><summary>Routes (${g.adj[site.index].length})</summary><div class="links">${neighbors}</div></details>`;
  }
}
