import { defineConfig } from "vite"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@ui-sdk")) return "ui-sdk"
          if (id.includes("node_modules/react")) return "react"
          return undefined
        }
      }
    }
  }
})
