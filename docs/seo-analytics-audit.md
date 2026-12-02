# Auditoría técnica y SEO — Axoryn

## Comprobaciones estáticas
- Referencias locales y anclas: comprobar contra árbol Git antes del merge.
- JSON-LD: ProfessionalService, catálogo de servicios, WebSite, FAQ existente.
- Canonical y sitemap: URL actual de GitHub Pages; cambiar juntos al activar dominio.
- Formularios: límites HTML, timeout, bloqueo concurrente y confirmación de servidor. El honeypot cliente NO sustituye un filtro servidor.
- Accesibilidad: animaciones de entrada una sola vez; revisar foco, contraste y zoom en navegador.
- No se ha ejecutado Lighthouse ni se ha probado un envío real.

## Activación GA4 (pendiente)
1. Crear propiedad y flujo web para el dominio definitivo. Obtener ID G-... .
2. Implementar panel de consentimiento con aceptar, rechazar y retirar, sin cargar GA antes de aceptación; actualizar política de privacidad/cookies. No habilitar el adaptador hasta entonces.
3. Configurar medición sin enviar datos de formularios, direcciones de correo, teléfonos, texto de mensajes ni URL con parámetros personales. Desactivar medición mejorada de enlaces/formularios si puede enviar dichos datos. Revisar configuración de Google Signals y publicidad.
4. Cargar etiqueta GA4 tras consentimiento, invocar AxorynAnalytics.enable() y comprobar DebugView. Al retirar consentimiento, detener medición y gestionar cookies.
5. Marcar generate_lead como evento clave; clics WhatsApp y email son intención, no contactos confirmados.

## Search Console
- Verificar propiedad de dominio mediante TXT DNS.
- Enviar sitemap del dominio definitivo. Inspeccionar portada y casos de estudio.
- Comprobar HTTPS, redirecciones, canonical, cobertura y Core Web Vitals.
- No publicar páginas locales duplicadas ni datos de empresa no acreditados.

## Pruebas pendientes antes de cerrar
- Lighthouse móvil y escritorio, Chrome/Firefox/Safari, 320/375/768/1440 px, zoom 200%, teclado.
- Envío controlado de formulario, errores y timeout, protección de servidor y privacidad del proveedor.
- Revisar capturas y vídeo por datos personales.
- Confirmar logotipo de redes sociales, favicon y correo corporativo.
