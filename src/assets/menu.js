const toggle = document.querySelector(".toggle");
const nav = document.querySelector("#navigation");
const mobile = window.matchMedia("(max-width: 60rem)");

function closeMenu() {
  toggle.setAttribute("aria-expanded", "false");
  nav.classList.remove("is-open");
}

toggle.hidden = false;
document.documentElement.classList.add("has-menu");
toggle.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") === "false";
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("is-open")) {
    closeMenu();
    toggle.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".head-inner")) closeMenu();
});
mobile.addEventListener("change", closeMenu);
const gameButton = document.querySelector("[data-game]");
if (gameButton) {
  gameButton.hidden = false;
  gameButton.addEventListener("click", () => {
    const container = document.querySelector("#game");
    const frame = document.createElement("iframe");
    frame.src = gameButton.dataset.game;
    frame.title = container.dataset.title;
    frame.allowFullscreen = true;
    container.appendChild(frame);
    frame.focus();
    gameButton.hidden = true;
  }, { once: true });
}

// Keep each original video link usable. Contact the player only on request.
const players = new Set();
for (const link of document.querySelectorAll(".reading a[href]")) {
  const url = new URL(link.href);
  const id = url.hostname === "youtu.be" ? url.pathname.slice(1) :
    ["www.youtube.com", "youtube.com"].includes(url.hostname) ? url.searchParams.get("v") : null;
  if (!id || !/^[\w-]{11}$/.test(id) || players.has(id)) continue;
  players.add(id);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "video-play";
  button.textContent = "▶ YouTube";
  link.after(" ", button);
  button.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.className = "video-player";
    frame.src = "https://www.youtube-nocookie.com/embed/" + id;
    frame.title = "YouTube · " + document.title;
    frame.allowFullscreen = true;
    button.replaceWith(frame);
  }, { once: true });
}
