# Fuentes autoalojadas

Las fuentes de esta maqueta se sirven desde esta carpeta, sin pedir nada a servidores externos.

- Origen: Google Fonts (`fonts.googleapis.com` para el CSS y `fonts.gstatic.com` para los archivos).
- Fecha de descarga: 2026-11-13.
- CSS pedido (con un User-Agent de Chrome 130 para obtener woff2):
  `https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Figtree:wght@400;600;700&display=swap`
- Se conservaron solo los subconjuntos `latin` y `latin-ext`. Se descartó `vietnamese`.
- Los pesos de cada familia apuntan al mismo archivo (variable), así que hay un archivo por familia y subconjunto.

## Archivos

| Archivo | Familia | Subconjunto | Tamaño |
| --- | --- | --- | --- |
| `bricolage-grotesque-latin.woff2` | Bricolage Grotesque (600 y 700) | latin | 76868 bytes (75,1 KiB) |
| `bricolage-grotesque-latin-ext.woff2` | Bricolage Grotesque (600 y 700) | latin-ext | 30636 bytes (29,9 KiB) |
| `figtree-latin.woff2` | Figtree (400, 600 y 700) | latin | 20184 bytes (19,7 KiB) |
| `figtree-latin-ext.woff2` | Figtree (400, 600 y 700) | latin-ext | 10228 bytes (10,0 KiB) |

Total de los cuatro archivos: 137916 bytes (134,7 KiB).

`fuentes.css` contiene los `@font-face` tal como los devolvió Google Fonts (mismo `font-family`, `font-weight`, `font-stretch`, `unicode-range` y `font-display: swap`), con la ruta `src` cambiada a los archivos locales.

## Licencia

Ambas fuentes se distribuyen bajo la SIL Open Font License 1.1 (https://openfontlicense.org), que permite usarlas, copiarlas y alojarlas por cuenta propia.

- Bricolage Grotesque: https://github.com/ateliertriay/bricolage
- Figtree: https://github.com/erikdkennedy/figtree
