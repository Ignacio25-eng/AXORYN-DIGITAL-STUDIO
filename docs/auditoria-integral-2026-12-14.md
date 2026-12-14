# Auditoría integral de Axoryn · 14 de diciembre de 2026

## Referencia inicial

La rama `main` partía de `b507c18`. Las PR [#38](https://github.com/Ignacio25-eng/AXORYN-DIGITAL-STUDIO/pull/38), [#39](https://github.com/Ignacio25-eng/AXORYN-DIGITAL-STUDIO/pull/39), [#40](https://github.com/Ignacio25-eng/AXORYN-DIGITAL-STUDIO/pull/40) y [#41](https://github.com/Ignacio25-eng/AXORYN-DIGITAL-STUDIO/pull/41) figuran como fusionadas y son ancestros de la revisión auditada. Sus cambios de posicionamiento local, contenido de servicios, autoría y condiciones están presentes.

- Las siete páginas del sitemap, `robots.txt`, `sitemap.xml`, la imagen social y los recursos propios comprobados de la portada respondieron 200 y sus bytes coincidieron con los objetos Git de `main`. El HTML de error también coincidió al solicitar directamente `/404.html`. El favicon PNG, el SVG y el icono de Apple respondieron 200.
- HTTP, el host con `www` y la antigua URL de GitHub Pages redirigieron en un salto a la portada HTTPS. Una ruta anidada inexistente devolvió 404. La portada duplicada `/index.html` devolvió 200 y declaró la raíz como canónica.
- Tanto las IP resueltas del dominio raíz como las cabeceras públicas de la portada apuntan a GitHub Pages. Los servidores DNS autoritativos son de Cloudflare. El Worker de contacto respondió desde Cloudflare a un preflight CORS válido con 204 y sin crear consultas. La observación del dominio raíz es compatible con DNS sin proxy y deja por confirmar el alcance efectivo de Crawler Hints. [Cloudflare DNS](https://developers.cloudflare.com/dns/proxy-status/) · [Crawler Hints](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/)

## Hallazgos y cambios por fase

| Fase | Hallazgo y decisión |
|---|---|
| SEO técnico | Las siete URL ya tenían títulos, descripciones, canónicas y contenido diferenciado. Se alinearon Open Graph y Twitter Cards en servicios, casos y condiciones con la metadata de cada página. Se añadieron dimensiones y texto alternativo a la imagen social. La portada conserva `WebSite` con el nombre comercial y el nombre alternativo. Se quitaron `priority` y `changefreq` del sitemap. Los iconos de la página 404 usan la raíz para funcionar también cuando se visita una URL anidada inexistente. |
| Contenido | Las páginas existentes cubren diseño web en Madrid y Collado Villalba, programación en Madrid y la Sierra de Guadarrama, software de gestión a medida, automatización con IA y contratación remota en España. El saludo de la demostración dejó de ser un encabezado del documento. Los casos existentes enlazan al autor y a los servicios pertinentes. |
| GEO | El `robots.txt` público permitía a todos los agentes. La rama expresa exclusión para `GPTBot`, `ClaudeBot` y `Google-Extended`. Mantiene disponible el contenido público para los rastreadores de búsqueda. El sitio conserva el contenido visible como fuente principal. La FAQ existente sigue en HTML y JSON-LD. Google retiró su resultado enriquecido de FAQ y no exige esquemas especiales para sus funciones generativas. |
| LinkedIn y GitHub | El perfil personal confirmado se enlaza desde la biografía y desde el nodo `Person`. GitHub y Malt corresponden al fundador y se movieron al mismo nodo. GitHub muestra el dominio en el perfil. El README del proyecto ahora explica el alcance de los casos y enlaza a ejemplos. La búsqueda pública no permitió confirmar una página empresarial de LinkedIn. Malt respondió 403 y LinkedIn devolvió 999 al cliente HTTP usado. |
| Confianza comercial | Portada, formulario y condiciones concuerdan en cuatro meses de soporte gratuito y garantía comercial según su alcance, respuesta inicial en 48 horas laborables y mantenimiento opcional. Se conservan las cláusulas de entregables, código fuente, documentación y transición. La formación DAM y las prácticas siguen declaradas por el titular. Se retiró la edad fija y se hizo visible que las capturas de la aplicación usan datos de demostración. La portada y las páginas de servicio describen presupuestos por alcance. No se halló un tarifario público de Axoryn en las páginas auditadas. |
| Seguridad y privacidad | GitHub Pages servía fuentes y configuración auxiliar bajo el dominio. La configuración Jekyll excluye esos archivos del sitio generado y CI comprueba el resultado. El repositorio público sigue siendo visible. El Worker conserva límites y validación de entradas, Siteverify con comprobación de host y acción, entrega autenticada y escritura idempotente mediante SQL parametrizado. El cambio del Worker añade `nosniff` y UTF-8 explícito a las respuestas JSON. La política de privacidad deja de describir un formulario de opiniones retirado. |
| Rendimiento y accesibilidad | Cinco capturas pasan a WebP de 1672 × 941, con dimensiones en HTML y carga diferida. Los PNG se conservan como respaldo. Las condiciones reciben navegación semántica y respetan la preferencia de movimiento reducido. Se corrigieron los errores de HTML detectados por el validador. |
| Prevención | CI verifica enlaces internos y anclas, metadatos, JSON-LD, canónicas, sitemap, robots, HTML, JavaScript, accesibilidad y ausencia de desbordamiento horizontal. Las pruebas nuevas comprueban menú por teclado, foco en el visor y retorno al cerrarlo, selección de WebP y envío interceptado del formulario. También se comprueba la salida de publicación sin desplegarla. |

[Nombre de sitio en Google](https://developers.google.com/search/docs/appearance/site-names) · [Sitemaps de Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [IA generativa en Google Search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) · [Jekyll en GitHub Pages](https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll)

## Rastreo y citación

| Tipo | Identidades y resultado |
|---|---|
| Búsqueda automática | `Googlebot`, `bingbot`, `OAI-SearchBot`, `PerplexityBot` y `Claude-SearchBot` recibieron HTTP 200 al solicitar la portada con esos identificadores. El archivo propuesto permite sus solicitudes a las siete canónicas. |
| Recuperación por petición del usuario | `ChatGPT-User`, `Perplexity-User` y `Claude-User` también recibieron 200 en la prueba de cabeceras. OpenAI y Perplexity documentan que robots.txt puede no regir de igual modo las consultas iniciadas por usuarios. |
| Entrenamiento y usos externos a Search | `GPTBot` y `ClaudeBot` recibieron 200 con las reglas públicas vigentes. La rama les expresa exclusión de rastreo. `Google-Extended` es un token de robots, sin un agente HTTP propio, que controla ciertos usos de entrenamiento y fundamentación fuera de Google Search. |

Las pruebas con identificadores de agente solo demuestran la respuesta HTTP desde la conexión de auditoría. El rastreo desde IP verificadas, la indexación efectiva y las citas requieren inspección o registros del proveedor. Bing Webmaster Tools ofrece datos de citación en AI Performance. Los nuevos controles de entrenamiento y fundamentación anunciados por Microsoft entran en aplicación a partir del 1 de febrero de 2027, según su anuncio. [Google](https://developers.google.com/search/docs/fundamentals/gen-ai-controls) · [OpenAI](https://developers.openai.com/api/docs/bots) · [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) · [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) · [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) · [Controles de Bing](https://blogs.bing.com/search/2026/10/your-content-your-choice-clearer-preferences-for-training-and-grounding/)

## Medición de laboratorio

Lighthouse 13.8.0 sobre la portada servida localmente, con la misma máquina y el dominio del widget bloqueado en ambas revisiones para la comparación. La tabla recoge la primera ejecución de cada combinación. LCP es el tiempo de presentación del mayor elemento visible. CLS mide desplazamientos visuales. TBT aproxima el tiempo que el hilo principal supera su presupuesto por tarea.

| Métrica | Móvil base | Móvil rama | Escritorio base | Escritorio rama |
|---|---:|---:|---:|---:|
| Rendimiento / 100 | 71 | 65 | 68 | 84 |
| LCP | 2,05 s | 2,05 s | 0,54 s | 0,43 s |
| CLS | 0 | 0 | 0 | 0,010 |
| TBT | 1.390 ms | 3.363 ms | 1.111 ms | 365 ms |
| Transferencia observada | 2.396.000 B | 340.280 B | 2.479.234 B | 423.514 B |

Accesibilidad, buenas prácticas y SEO de Lighthouse obtuvieron 100 en las cuatro ejecuciones de la tabla. Las cinco capturas pasan de 10.901.990 a 563.186 bytes en conjunto, un 94,8 % menos. La repetición móvil, ejecutada en orden inverso, dio 73 → 77 de rendimiento, 2,47 → 2,04 s de LCP, 0 → 0 de CLS, 1.060 → 865 ms de TBT y 2.396.000 → 340.338 bytes transferidos. La bajada de peso se reprodujo. El rendimiento y el TBT móvil variaron entre ejecuciones y no permiten afirmar una mejora estable. La consulta pública de PageSpeed Insights devolvió 429. Quedaron sin verificar LCP, INP y CLS de usuarios reales.

## Pruebas y revisión de seguridad

- El verificador local procesó nueve archivos HTML, incluido el token de verificación, con análisis de sintaxis JavaScript, JSON-LD, enlaces locales y metadatos. HTML Validate revisó los ocho documentos HTML completos. El token de Google queda fuera del validador de documentos porque es un archivo de verificación.
- Pasaron los tres tests del contacto en Node, incluida la lógica de validación y reintento de notificaciones con SQLite en memoria. Pasó la compilación local del servidor .NET, con 0 errores y 0 avisos.
- Chromium, Firefox y WebKit pasaron 32 comprobaciones axe por motor sobre ocho páginas a 320, 375, 768 y 1440 píxeles. La ampliación de la cobertura detectó que las condiciones dejaban su barra superior fuera de los landmarks. Tras convertirla en navegación, el resultado fue cero infracciones de axe, cero desbordamientos y cero errores JavaScript. Pasaron también las interacciones por teclado y el envío simulado en los tres motores.
- GitHub Actions completó las pruebas de sitio y la compilación Jekyll con éxito. La comprobación de salida confirmó que los archivos auxiliares excluidos ya no están en el sitio generado y que CNAME, verificación de Google, robots, sitemap y los archivos públicos comprobados se conservan. [Ejecución de CI](https://github.com/Ignacio25-eng/AXORYN-DIGITAL-STUDIO/actions/runs/49396370612)
- Gitleaks 8.30.1 escaneó 120 commits y el árbol de trabajo con resultados redactados. No detectó coincidencias. Las comprobaciones públicas de `/.env` y `/.git/config` devolvieron 404. La clave pública del widget es un identificador de cliente. La revisión de código cubrió límites, CORS, orígenes, texto plano en correo, consultas parametrizadas y el flujo de interfaz. No se enviaron correos de prueba ni se escribieron filas en producción. [Requisitos de Turnstile](https://developers.cloudflare.com/turnstile/get-started/) · [Validación de tokens](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- La revisión visual cubrió capturas publicadas y variantes WebP. La interfaz de demostración muestra nombres y valores plausibles. La condición de ficticios procede de la documentación del proyecto y requiere confirmación del titular para las capturas antiguas que siguen rastreadas por Git.
- La respuesta pública de portada no incluía CSP, `X-Content-Type-Options` ni protección de encuadre. Una política CSP aplicada exige probar scripts y estilos integrados, el iframe del widget y la llamada al Worker. [CSP de Turnstile](https://developers.cloudflare.com/turnstile/reference/content-security-policy/)

## Pendientes que requieren acceso del titular

1. Facilitar la URL empresarial de LinkedIn o enlazar axoryn.es desde el perfil de empresa para comprobarla. Confirmar la vigencia del perfil de Malt y, si interesa, añadir una biografía al perfil personal de GitHub. Completar la verificación de Google Business Profile.
2. Consultar en Search Console y Bing el estado de las siete URL, los Core Web Vitals de campo y las citas registradas. En Cloudflare, comprobar el estado de proxy, los eventos de rastreadores verificados y si se generan avisos IndexNow para el dominio. Si se autoriza un cambio, validar TLS y Turnstile antes de aplicar cabeceras o modificar el proxy. Una redirección de `/index.html` también requiere comprobación en la capa HTTP.
3. Confirmar en Cloudflare y el buzón la retención y supresión de consultas, los encargados y región de tratamiento, registros de Turnstile y notificaciones fallidas. El receptor de D1 y el envío real quedaron fuera de las pruebas públicas. Si se autoriza una comprobación completa, usar un mensaje ficticio en un entorno controlado y verificar una fila y una notificación. [Guía de la AEPD](https://www.aepd.es/guias/guia-modelo-clausula-informativa.pdf)
4. Confirmar procedencia de las capturas antiguas, y completar la revisión con lector de pantalla y dispositivos físicos. Repetir Lighthouse móvil en condiciones estables y validar el tiempo de bloqueo antes de atribuirle una causa.
5. El cambio de cabecera del Worker requiere un despliegue separado y autorizado. Revisar la salida Jekyll en CI y verificar las rutas públicas después del merge manual.

## Coste y alcance

0 € de coste adicional. Sin servicios contratados ni créditos de OpenSEO consumidos. La rama se entrega para revisión. El despliegue y el merge quedan bajo control del titular.
