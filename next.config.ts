import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // El panel es un dashboard autenticado por usuaria: casi todo es dinámico
  // por naturaleza (sesión, establecimiento activo, permisos). El modelo de
  // Cache Components de Next 16 exigiría envolver cada página en Suspense o
  // marcarla "use cache" sin beneficio real aquí, así que se desactiva.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
