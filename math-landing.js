// The optional bonus after a flight: signal the landing when the craft is over
// the striped pad. With reduced motion, or by choice, it moves in steps. It
// starts at once, because she has just asked for it.
const zone = { start: 57, end: 80 };
const nearEdge = 8;
const farEdge = 92;
const spacecraft = `<svg viewBox="0 0 58 56" fill="none" aria-hidden="true" stroke="#252843" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
<path class="landing-flame" d="M23 36q-1 7 6 15 6-8 6-15Z" fill="#ffc77e"/>
<path d="m24 35-2 5h14l-2-5" fill="#8f87ad"/>
<path d="m17 29-6 12-5 1h12l3-11m17-1 6 11 7 1H39l-3-11" fill="#f5cf87"/>
<path d="M13 31c0-9 3-17 10-22l6-5 6 5c7 5 10 13 10 22l-7 5H20Z" fill="#fbebcd"/>
<path d="m13 30 7 6h18l7-6-3-3H16Z" fill="#c89abc"/>
<path d="M20 21c1-6 4-10 9-11 5 1 8 5 9 11l-2 3H22Z" fill="#2c496a"/>
<path d="m23 18 5-5m0 7 5-5" stroke="#91d8df" stroke-width="2"/>
<path d="M11 31h37" stroke="#5c486c" stroke-width="2.4"/>
<circle cx="22" cy="31" r="1" fill="#ffcd78" stroke="none"/><circle cx="36" cy="31" r="1" fill="#ffcd78" stroke="none"/>
</svg>`;
const hills = `<svg aria-hidden="true" class="landing-hills" viewBox="0 0 500 80" preserveAspectRatio="none"><path d="m0 45 47-16 9 3 37-15 61 27 33-9 49 17 49-6 41-22 25 8 35-19 14 8 36-21 64 27v53H0Z" fill="#4c4b78"/><path d="m0 58 71-15 26 9 55-8 57 13 52-3 42 8 51-17 67 3 79-17v49H0Z" fill="#79749b"/></svg>`;
class OrbitalLanding extends HTMLElement {
  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;
    this.manual = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.phase = "idle";
    this.position = nearEdge;
    this.visible = true;
    this.dir = "rtl";
    this.innerHTML = `<section class="landing-box" aria-label="משחק בונוס: נחיתה על הירח">
    <header class="landing-head"><span class="landing-emblem" aria-hidden="true">${spacecraft}</span><div><small>משחק בונוס</small><h2>נחיתה על הירח</h2></div></header>
    <p class="landing-instructions"></p>
    <div class="landing-field" aria-hidden="true">
      <i class="landing-moon"></i><i class="landing-stars"></i>${hills}
      <span class="landing-zone"><i></i></span>
      <span class="landing-craft">${spacecraft}</span>
      <span class="landing-sparkles">✧　✦　✧</span>
    </div>
    <div class="landing-status" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="landing-controls"><button type="button" class="landing-button landing-main"></button><button type="button" class="landing-step landing-mode"></button></div>
  </section>`;
    this.box = this.querySelector(".landing-box");
    this.main = this.querySelector(".landing-main");
    this.secondary = this.querySelector(".landing-mode");
    this.status = this.querySelector(".landing-status");
    this.field = this.querySelector(".landing-field");
    this.craft = this.querySelector(".landing-craft");
    this.querySelector(".landing-zone").style.cssText = `left:${zone.start}%;width:${zone.end - zone.start}%`;
    this.events = new AbortController();
    this.addEventListener("click", (e) => this.handleClick(e), { signal: this.events.signal });
    if ("IntersectionObserver" in window) {
      this.observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible) this.animate();
        else this.stop();
      });
      this.observer.observe(this);
    }
    this.start();
  }
  disconnectedCallback() {
    this.stop();
    this.observer?.disconnect();
    this.events?.abort();
    this.initialized = false;
  }
  handleClick(event) {
    if (event.target.closest(".landing-main")) {
      if (this.phase === "flying") this.land();
      else this.start();
      return;
    }
    if (this.phase !== "flying") return;
    if (event.target.closest(".landing-field")) {
      this.land();
      return;
    }
    if (event.target.closest(".landing-mode")) {
      if (!this.manual) {
        this.manual = true;
        this.start();
        this.secondary.focus({ preventScroll: true });
      } else {
        this.advance(8);
        this.describePosition();
      }
    }
  }
  start() {
    this.stop();
    this.phase = "flying";
    this.position = nearEdge;
    this.direction = 1;
    this.box.dataset.phase = this.phase;
    this.box.dataset.manual = String(this.manual);
    this.querySelector(".landing-instructions").textContent = this.manual ? "קדמי את החללית בצעדים. כשהיא מעל המשטח המפוספס, תני אות נחיתה." : "כשהחללית מעל המשטח המפוספס, לחצי על מקש הרווח או הקישי לנחיתה.";
    this.main.textContent = "אות נחיתה";
    this.secondary.textContent = this.manual ? "צעד במסלול" : "לעבור לטיסה בצעדים";
    this.secondary.hidden = false;
    this.status.textContent = "";
    this.paint();
    if (this.manual) this.describePosition();
    this.main.focus({ preventScroll: true });
    this.animate();
  }
  advance(distance) {
    this.position += this.direction * distance;
    if (this.position >= farEdge) {
      this.position = farEdge;
      this.direction = -1;
    }
    if (this.position <= nearEdge) {
      this.position = nearEdge;
      this.direction = 1;
    }
    this.paint();
  }
  paint() {
    this.craft.style.left = this.position + "%";
  }
  animate() {
    if (this.frame || this.phase !== "flying" || this.manual || !this.visible || !this.isConnected) return;
    const tick = (now) => {
      const elapsed = this.lastTime == null ? 0 : Math.min(50, now - this.lastTime);
      this.lastTime = now;
      this.advance(elapsed * 0.03);
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  stop() {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lastTime = null;
  }
  onPad() {
    return this.position >= zone.start && this.position <= zone.end;
  }
  describePosition() {
    if (this.onPad()) this.status.textContent = "את מעל המשטח. אפשר לנחות!";
    else {
      const distance = this.position < zone.start ? zone.start - this.position : this.position - zone.end;
      const side = this.position < zone.start ? "משמאל" : "מימין";
      const away = Math.ceil(distance / 8);
      this.status.textContent = `החללית ${side} למשטח, במרחק ${away === 1 ? 'צעד אחד' : away + ' צעדים'}.`;
    }
  }
  land() {
    this.stop();
    const success = this.onPad();
    this.phase = success ? "landed" : "flyby";
    this.box.dataset.phase = this.phase;
    this.status.textContent = success ? "נחיתה רכה! החללית הגיעה לבסיס." : "החללית חלפה ליד המשטח. אפשר לנסות שוב!";
    this.main.textContent = success ? "עוד סיבוב" : "ניסיון נוסף";
    this.secondary.hidden = true;
    this.main.focus({ preventScroll: true });
  }
}
if (!customElements.get("orbital-landing")) customElements.define("orbital-landing", OrbitalLanding);
// leave: the button that returns to the page she came from.
export function mountLanding(host, leave = "") {
  host.replaceChildren(document.createElement("orbital-landing"));
  host.querySelector(".landing-controls").insertAdjacentHTML("beforeend", leave);
}
