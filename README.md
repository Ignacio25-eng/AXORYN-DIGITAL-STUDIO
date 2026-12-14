# Axoryn Digital Studio · Portfolio

Portfolio profesional de **Ignacio Garrido Martínez**, fundador de Axoryn Digital Studio y desarrollador independiente. Ofrece diseño web, aplicaciones de gestión y automatización a medida en Madrid y la Sierra de Guadarrama, con servicio remoto en toda España.

🌐 **Web publicada:** https://axoryn.es/

El objetivo de la web es presentar servicios, mostrar proyectos y facilitar que un negocio pueda explicar qué necesita y ponerse en contacto.

## Proyectos

### Aplicación de gestión para peluquería
Aplicación con agenda, caja, stock y control del equipo. Es un proyecto para un negocio real en desarrollo y validación. La imagen muestra una demostración. [Caso de estudio](https://axoryn.es/casos/peluqueria.html).

![Demostración de la caja de la aplicación de gestión](img/capturas/gestion-demo-caja.webp)

### Web de reservas para peluquería
Web de presentación con servicios, galería y solicitud de citas online. [Ver proyecto](https://ignacio25-eng.github.io/Web-Peluqueria-Alpedrete/).

![Servicios de la web de reservas](img/capturas/reservas-servicios.jpg)

### Web para dietética
Web de presentación de servicios y proceso de trabajo incluida en el portfolio. [Caso de estudio](https://axoryn.es/casos/dietetica.html).

![Servicios de la web para dietética](img/capturas/dietetica-servicios.jpg)

## Qué incluye el portfolio

- Presentación de servicios de desarrollo web, aplicaciones de gestión y mejoras/automatizaciones.
- Galería de proyectos con capturas y ventanas de detalle.
- Diseño adaptable a móvil, tablet y escritorio.
- Formulario de contacto con Cloudflare Turnstile y D1.
- Preguntas frecuentes, aviso legal y política de privacidad.
- Metadatos para compartir en redes y datos estructurados JSON-LD.
- Navegación por teclado y soporte para movimiento reducido.

## Tecnologías

- **HTML5** para la estructura.
- **CSS3** para el diseño responsive y las animaciones.
- **JavaScript** sin framework para interacciones, formularios y ventanas de detalle.
- **ASP.NET Core / .NET 10** como servidor local sencillo para abrir la web desde Visual Studio o con `dotnet run`.
- **GitHub Pages** para publicar la versión estática.

## Ejecutar en local

Necesitas tener instalado el SDK de **.NET 10**.

```bash
dotnet restore
dotnet run
```

Con el perfil incluido en el proyecto, la web se abre en:

```
http://localhost:5080
```

También puedes abrir directamente `index.html` en un navegador para revisar la versión estática.

Para validar cambios, ejecuta `python3 scripts/check-site.py` y `node --test scripts/contact.test.mjs` con Node.js 22. GitHub Actions ejecuta también las pruebas de navegador y genera informes de axe y Lighthouse.

## Estructura principal

```text
Mi-Web/
├── img/
│   └── capturas/     # Capturas de los proyectos
├── Properties/
│   └── launchSettings.json
├── index.html        # Portfolio, estilos y JavaScript
├── Program.cs        # Servidor local ASP.NET Core
└── Mi-Web.csproj     # Proyecto .NET 10
```

## Formularios y privacidad

El formulario guarda las consultas en D1. El Worker privado puede enviar las consultas nuevas completas al buzón de Axoryn, con la dirección de la persona en el campo «Responder a». Véase [guía de activación](docs/turnstile-setup.md).

Consulta el aviso legal y la política de privacidad incluidos en el propio sitio para conocer los datos tratados y los derechos de las personas usuarias.

---

© Ignacio Garrido · Axoryn Digital Studio
