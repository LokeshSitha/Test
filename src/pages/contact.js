import "../style.css";
import { mountChrome, initReveals, showToast } from "../store.js";

mountChrome({ active: "contact" });
initReveals();

const form = document.getElementById("contact-form");
const field = name => form.elements.namedItem(name);

form.addEventListener("submit", event => {
  event.preventDefault();
  const name = field("name").value.trim();
  const email = field("email").value.trim();
  const phone = field("phone").value.trim();
  const message = field("message").value.trim();

  if (!name || !email || !message) {
    showToast("Please fill in your name, email and message");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast("Please enter a valid email address");
    return;
  }

  const text = [
    "Hi L2M Women's Street!",
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : "",
    `Message: ${message}`
  ]
    .filter(Boolean)
    .join("\n");

  window.open(
    `https://wa.me/919491132945?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener,noreferrer"
  );
  form.reset();
  showToast(`Thanks ${name}! Continue in WhatsApp to send your message.`);
});

document.getElementById("contact-whatsapp").addEventListener("click", () => {
  const text = encodeURIComponent("Hi L2M Women's Street! I'd like to know more about your collection.");
  window.open(`https://wa.me/919491132945?text=${text}`, "_blank", "noopener,noreferrer");
});
