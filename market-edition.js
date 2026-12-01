"use strict";

(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const easeOut = "cubic-bezier(.23,1,.32,1)";
  const posters = document.getElementById("market-posters");
  const featured = {
    tomatoes: {name: "Томаты", variety: "мясистые.", description: "Много мякоти, тонкая кожица и тот самый сок для хлебной корочки.", action: "Выбрать томаты"},
    basil: {name: "Базилик", variety: "зелёный.", description: "Душистые листья для соуса и свежего салата. Порвите руками перед самой подачей.", action: "Выбрать базилик"},
    pears: {name: "Груши", variety: "конференция.", description: "Медовые дольки к сыру и плотные половинки для запекания со сливами.", action: "Выбрать груши"}
  };

  function animateChange(el, frames, duration) {
    if (reduced.matches || !el.animate) return;
    el.getAnimations().filter(animation => animation.id === "market-swap").forEach(animation => animation.cancel());
    const animation = el.animate(frames, {duration, easing: easeOut});
    animation.id = "market-swap";
    return animation;
  }

  if (posters) {
    const ids = Object.keys(featured);
    const buttons = Array.from(posters.querySelectorAll("[data-poster]"));
    const heading = document.getElementById("poster-title");
    const deck = document.getElementById("poster-variety");
    const price = document.getElementById("poster-price");
    const link = document.getElementById("poster-product");
    const stage = posters.querySelector(".poster-stage");
    const frames = posters.querySelector(".poster-frames");
    let contact = null;
    let activeSheet = null;

    function turnSheet(previous, next, direction) {
      activeSheet?.remove();
      activeSheet = null;
      frames.querySelectorAll("[data-photo]").forEach(img => {
        img.getAnimations().filter(a => a.id === "market-swap").forEach(a => a.cancel());
        img.style.removeProperty("z-index");
      });
      if (reduced.matches || !next.animate) return;

      const sheet = previous.cloneNode(false);
      sheet.removeAttribute("data-photo");
      sheet.removeAttribute("aria-hidden");
      sheet.setAttribute("role", "presentation");
      sheet.alt = "";
      sheet.className = "outgoing-poster";
      frames.append(sheet);
      activeSheet = sheet;
      next.style.zIndex = "3";
      const from = direction > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";
      const axis = direction > 0 ? "right center" : "left center";
      animateChange(sheet, [
        {transform:"translateX(0) scale(1)"},
        {transform:"translateX(" + (-14 * direction) + "%) scale(1.035)"}
      ], 460);
      const turn = animateChange(next, [
        {clipPath:from, transform:"translateX(" + (11 * direction) + "%) scale(1.06)",transformOrigin:axis},
        {clipPath:"inset(0 0 0 0)", transform:"translateX(0) scale(1)",transformOrigin:axis}
      ], 460);
      turn.finished.catch(() => {}).finally(() => {
        sheet.remove();
        if (activeSheet === sheet) {
          activeSheet = null;
          next.style.removeProperty("z-index");
        }
      });
    }

    function select(id, focus = false, direction) {
      if (!featured[id]) return;
      const button = buttons.find(el => el.dataset.poster === id);
      if (focus) button.focus({preventScroll: true});
      const previousId = posters.dataset.current;
      if (previousId === id) return;
      direction ??= ids.indexOf(id) > ids.indexOf(previousId) ? 1 : -1;
      const p = inventory.get(id);
      const feature = featured[id];
      posters.dataset.current = id;
      posters.querySelectorAll("[data-photo]").forEach(img => {
        if (img.dataset.photo === id) img.removeAttribute("aria-hidden");
        else img.setAttribute("aria-hidden", "true");
      });
      turnSheet(frames.querySelector('[data-photo="' + previousId + '"]'), frames.querySelector('[data-photo="' + id + '"]'), direction);
      buttons.forEach(el => {
        el.setAttribute("aria-pressed", String(el === button));
        el.tabIndex = el === button ? 0 : -1;
      });
      heading.textContent = feature.name;
      deck.textContent = feature.variety;
      document.getElementById("poster-desc").textContent = feature.description;
      price.textContent = money(p.price);
      document.getElementById("poster-weight").textContent = p.unit;
      link.textContent = feature.action;
      link.href = "product-" + id + ".html";
      animateChange(heading.parentElement, [{transform: "translateX(" + (19 * direction) + "px)",opacity:.35},{transform:"translateX(0)",opacity:1}], 280);
      animateChange(price.parentElement, [{transform:"translateX(" + (-12 * direction) + "px) rotate(" + (-6 + 8 * direction) + "deg) scale(.94)"},{transform:"translateX(0) rotate(-6deg) scale(1)"}], 310);
      document.getElementById("announce").textContent = p.name + ". " + money(p.price) + " за " + p.unit;
    }
    function step(delta, focus) {
      const current = ids.indexOf(posters.dataset.current);
      select(ids[(current + delta + ids.length) % ids.length], focus, delta);
    }
    for (const button of buttons) {
      button.addEventListener("click", e => select(button.dataset.poster, e.detail === 0));
      button.addEventListener("keydown", e => {
        if (!["ArrowRight","ArrowLeft","Home","End"].includes(e.key)) return;
        e.preventDefault();
        if (e.key === "Home") select(ids[0], true);
        else if (e.key === "End") select(ids.at(-1), true);
        else step(e.key === "ArrowRight" ? 1 : -1, true);
      });
    }
    stage.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0 || e.target.closest("a,button")) return;
      contact = {id:e.pointerId,x:e.clientX,y:e.clientY};
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointercancel", () => { contact = null; });
    stage.addEventListener("pointerup", e => {
      if (!contact || contact.id !== e.pointerId) return;
      const dx = e.clientX-contact.x, dy=e.clientY-contact.y;
      contact=null;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy)*1.25) step(dx < 0 ? 1 : -1, false);
    });
  }

  const weekly = document.getElementById("weekly");
  if (weekly) {
    // Capture the current photograph before the shared basket handler changes the fruit.
    let oldPhoto = null;
    weekly.addEventListener("click", e => {
      const swap = e.target.closest("#swap-fruit");
      if (!swap || reduced.matches || e.detail === 0) return;
      oldPhoto?.remove();
      const photo=document.getElementById("box-photo");
      oldPhoto=photo.cloneNode(false);
      oldPhoto.removeAttribute("id");
      oldPhoto.setAttribute("aria-hidden", "true");
      oldPhoto.alt="";
      oldPhoto.className="box-previous-photo";
      photo.after(oldPhoto);
    },true);
    document.addEventListener("click", e => {
      if (!e.target.closest("#swap-fruit,[data-size]")) return;
      const amount=document.getElementById("box-total");
      if (e.detail !== 0) animateChange(amount,[{transform:"translateY(5px)",opacity:.45},{transform:"translateY(0)",opacity:1}],175);
      const previous=oldPhoto;
      oldPhoto=null;
      if (!previous) return;
      const next=document.getElementById("box-photo");
      next.decode().catch(() => {}).then(() => {
        if (!previous.isConnected) return;
        const motion=animateChange(previous,[{opacity:1,transform:"translateX(0)"},{opacity:0,transform:"translateX(-4%)"}],240);
        if (motion) motion.finished.catch(() => {}).finally(() => previous.remove());
        else previous.remove();
      });
    });
  }
})();
