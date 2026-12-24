/* Le HUD d'une partie (HTML par-dessus le canevas) : relous restants, barre du boss, score et étoiles,
   l'ami prêt à partir (la file des suivants est au pied du canon), rappel du pouvoir pendant le vol. */
import { enemyStillUrl, headUrl } from '../assets';
import type { WorldDef } from '../levels';
import { FRIEND_BY_ID } from '../sim/defs';
import type { Ent } from '../sim/entity';
import type { LevelDef } from '../sim/level';
import type { Sim } from '../sim/sim';

/** Icônes des boutons ronds (dessinées en SVG : nettes à toutes les tailles). */
const ICON_PAUSE =
  '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg>';
const ICON_RESTART =
  '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 1-7.4 5H2l3.5-4.5L9 9H6.8A6 6 0 1 0 12 6z"/></svg>';

export class Hud {
  /** Une icône par type de relou, avec le nombre restant. */
  private icons = new Map<string, { el: HTMLElement; left: number }>();
  private lastScore = -1;
  private queueKey = '';

  constructor(
    private root: HTMLElement,
    private sim: Sim,
    level: LevelDef,
    world: WorldDef,
    cb: { pause: () => void; restart: () => void },
  ) {
    const [s2, s3] = sim.thresholds();
    root.innerHTML = `
      <div class="hud-top">
        <div class="hud-left">
          <button class="hud-btn" data-act="pause" title="Pause" aria-label="Pause">${ICON_PAUSE}</button>
          <button class="hud-btn" data-act="restart" title="Recommencer" aria-label="Recommencer">${ICON_RESTART}</button>
          <div class="hud-level"><span class="hud-world" style="--c:${world.color}">${world.name}</span><b>${level.id} · ${level.name}</b></div>
        </div>
        <div class="hud-center">
          <div class="hud-enemies"></div>
          <div class="hud-boss" hidden><span></span><div class="bar"><i></i></div></div>
        </div>
        <div class="hud-right">
          <div class="hud-score"><small>SCORE</small><b>0</b></div>
          <div class="hud-stars" title="★★ ${s2} · ★★★ ${s3}"><i>★</i><i>★</i><i>★</i></div>
          <div class="hud-starbar"><div class="fill"></div><span class="mk" style="left:${(s2 / s3) * 100}%"></span></div>
        </div>
      </div>
      <div class="hud-bottom">
        <div class="hud-queue"></div>
        <div class="hud-hint" hidden></div>
      </div>`;
    const icons = root.querySelector('.hud-enemies')!;
    for (const e of sim.ents) {
      if (e.kind !== 'enemy') continue;
      const group = this.icons.get(e.enemy!);
      if (group) {
        group.left++;
        continue;
      }
      const el = document.createElement('div');
      el.className = `enemy-icon${e.enemyDef?.boss ? ' boss' : ''}`;
      // une vraie image (et non un fond CSS) : elle retombe sur le .png si la banque n'a pas le .webp
      el.innerHTML = `<img src="${enemyStillUrl(e.enemy!, e.variant)}" alt="">`;
      el.title = e.enemyDef!.label;
      icons.appendChild(el);
      this.icons.set(e.enemy!, { el, left: 1 });
    }
    for (const g of this.icons.values()) g.el.dataset.n = `×${g.left}`;
    const boss = sim.bosses[0];
    if (boss) {
      const b = root.querySelector<HTMLElement>('.hud-boss')!;
      b.hidden = false;
      b.querySelector('span')!.textContent = boss.enemyDef!.label;
    }
    root.querySelector('[data-act=pause]')!.addEventListener('click', cb.pause);
    root.querySelector('[data-act=restart]')!.addEventListener('click', cb.restart);
  }

  destroy() {
    this.root.innerHTML = '';
  }

  /** Un relou est tombé : son compteur baisse, l'icône est barrée quand il n'en reste plus. */
  kill(e: Ent) {
    const g = this.icons.get(e.enemy!);
    if (!g) return;
    g.left = Math.max(0, g.left - 1);
    g.el.dataset.n = `×${g.left}`;
    g.el.classList.toggle('dead', g.left === 0);
  }

  update() {
    this.updateScore();
    this.updateBoss();
    this.updateQueue();
    this.updateHint();
  }

  private updateScore() {
    const sim = this.sim;
    if (sim.score === this.lastScore) return;
    this.lastScore = sim.score;
    const [s2, s3] = sim.thresholds();
    this.root.querySelector('.hud-score b')!.textContent = sim.score.toLocaleString('fr-FR');
    this.root.querySelector<HTMLElement>('.hud-starbar .fill')!.style.width =
      `${Math.min(100, (sim.score / s3) * 100)}%`;
    // 1re étoile : la victoire ; 2e et 3e : les seuils de score
    const lit = [sim.enemiesLeft === 0, sim.score >= s2, sim.score >= s3];
    this.root
      .querySelectorAll<HTMLElement>('.hud-stars i')
      .forEach((s, i) => s.classList.toggle('on', lit[i]!));
  }

  private updateBoss() {
    const boss = this.sim.bosses[0];
    if (!boss) return;
    const r = boss.dead ? 0 : Math.max(0, boss.hp / boss.maxHp);
    this.root.querySelector<HTMLElement>('.hud-boss .bar i')!.style.width = `${r * 100}%`;
  }

  private updateQueue() {
    const sim = this.sim;
    const key = `${sim.queue.join(',')}|${sim.phase}`;
    if (key === this.queueKey) return;
    this.queueKey = key;
    // seulement l'ami prêt à partir : les suivants attendent déjà au pied du canon
    const id = sim.phase === 'aim' ? sim.queue[0] : undefined;
    const f = id ? FRIEND_BY_ID[id] : undefined;
    this.root.querySelector('.hud-queue')!.innerHTML = f
      ? `<div class="q-friend current" style="--fc:${f.color}" title="${f.name} — ${f.powerName} : ${f.desc}">
          <img src="${headUrl(f.id)}" alt="">
          <div class="q-info"><b>${f.name}</b><span>${f.power === 'none' ? 'Sans pouvoir' : f.powerName}</span></div>
        </div>`
      : '';
  }

  /** Rappel du pouvoir pendant le vol. */
  private updateHint() {
    const hint = this.root.querySelector<HTMLElement>('.hud-hint')!;
    const cur = this.sim.current;
    const show = !!cur && cur.friend!.power !== 'none' && cur.impactAt === undefined;
    if (show === !hint.hidden) return;
    hint.hidden = !show;
    if (!show) return;
    const f = cur.friend!;
    const touch = matchMedia('(pointer: coarse)').matches;
    const where = f.power === 'smash' ? 'Touche la cible' : touch ? 'Touche l’écran' : 'Clic ou Espace';
    hint.innerHTML = `<b>${where}</b> : ${f.powerName}`;
  }
}
