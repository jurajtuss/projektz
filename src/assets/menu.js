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
if (location.protocol === "file:") {
  for (const link of document.links) {
    if (link.protocol === "file:" && link.pathname.endsWith("/") && !link.hash) {
      link.href += "index.html";
    }
  }
}
