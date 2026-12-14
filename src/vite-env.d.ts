/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SYNC_ENABLED?: string;
  readonly VITE_SYNC_INTERVAL_MS?: string;
  /** `demo` = perfis de exemplo sem banco (somente apresentação). */
  readonly VITE_AUTH_MODE?: 'servidor' | 'demo';
  /** `hash` = rotas com # (prévia estática). */
  readonly VITE_ROUTER?: 'hash';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Versão do package.json, injetada pelo Vite. */
declare const __APP_VERSION__: string;

/** `true` só no build com VITE_AUTH_MODE=demo. */
declare const __DEMO__: boolean;
