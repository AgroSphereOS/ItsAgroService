import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, __dirname, "VITE_"), ...process.env };

  // O modo demo entra sem senha real. Nunca pode chegar ao ar em produção.
  if (process.env.VERCEL_ENV === "production" && env.VITE_AUTH_MODE === "demo") {
    throw new Error("VITE_AUTH_MODE=demo não é permitido no deploy de produção. Remova a variável no Vercel.");
  }

  // Arquivo único (tudo dentro do index.html) só para o preview offline.
  // Em produção os scripts ficam em arquivos separados: cache do navegador
  // funciona e a política de segurança (CSP) pode bloquear script embutido.
  const arquivoUnico = env.SINGLEFILE === "1";

  return {
    define: {
      // Modo demo: só nele os dados de exemplo (db/dados/semente.json) entram no build.
      __DEMO__: JSON.stringify(env.VITE_AUTH_MODE === "demo"),
      __APP_VERSION__: JSON.stringify(JSON.parse(readFileSync(path.join(__dirname, "package.json"), "utf8")).version),
    },
    plugins: [react(), tailwindcss(), ...(arquivoUnico ? [viteSingleFile()] : [])],
    build: arquivoUnico ? undefined : {
      rollupOptions: {
        output: {
          // Bibliotecas em pacotes próprios: mudam pouco, então ficam no cache entre versões.
          manualChunks(id: string) {
            if (!id.includes("node_modules")) return undefined;
            if (/[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)) return "react";
            if (/[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return "motion";
            if (id.includes("lucide-react")) return "icones";
            return "vendor";
          },
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
  };
});
