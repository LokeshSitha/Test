import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const page = path => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: page("./index.html"),
        shop: page("./shop.html"),
        product: page("./product.html"),
        collection: page("./collection.html"),
        about: page("./about.html"),
        contact: page("./contact.html"),
        cart: page("./cart.html"),
        checkout: page("./checkout.html")
      }
    }
  }
});
