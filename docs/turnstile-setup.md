# Activación del formulario de Axoryn — NO fusionar antes de verificar

Configuración del panel: Turnstile Managed para axoryn.es y www.axoryn.es, Worker público axoryn-contact-worker, privado axoryn-contact-storage, D1 axoryn-contact-db. Service binding CONTACT_RECEIVER y D1 CONTACT_INBOX. No publicar secretos. El formulario utiliza la clave pública y URL ya configuradas.

1. D1: conservar las seis columnas originales. Ejecutar backend/contact-inbox-migration.sql una sola vez (comprobar PRAGMA table_info antes). No borrar datos existentes. Los registros antiguos sin request_id no generan notificaciones automáticamente.
2. En Resend, verificar un subdominio dedicado de envío, p. ej. avisos.axoryn.es. No cambiar registros MX de axoryn.es (OVH). Crear API key restringida al envío. En el Worker privado, añadir RESEND_API_KEY como Secret y NOTIFY_FROM como texto (p. ej. Axoryn <notificaciones@avisos.axoryn.es>). Revisar privacidad y condiciones del proveedor.
3. Actualizar los dos Workers desde los archivos backend/contact-receiver.mjs y backend/contact-worker.mjs de esta rama. Mantener todos los bindings y secretos ya configurados. El privado no debe tener URL pública ni preview. Activar Cron Trigger * * * * * en el privado. No desplegar con Wrangler sin completar database_id y comprobar configuración.
4. El navegador cancela a los 10 s y conserva el UUID para reintentar el mismo contenido durante la visita. El Worker aplica presupuesto de 8,5 s; no es una garantía de latencia real. D1 impide duplicados del mismo UUID. La confirmación indica almacenamiento, no entrega de email. Cron envía los correos con reintentos limitados y clave idempotente. 'sent' significa aceptado por proveedor, no entrega garantizada. Revisar filas failed y pending. No reintentar manualmente una clave expirada sin verificar entrega.
5. Antes del merge, probar el frontend en entorno de pruebas autorizado, los orígenes, tokens inválidos, duplicados, fallo del receptor, notificación real, recuperación y latencia móvil. Verificar los checks de GitHub. Revisar política de privacidad y retención. Mantener FormSubmit hasta que se valide el reemplazo. No eliminar Workers antiguos sin revisar dependencias.


## Envío de consultas completas al buzón de Axoryn

Desplegar primero el nuevo código en `axoryn-contact-storage` y comprobar que la política de privacidad actualizada ya está publicada en axoryn.es. Activar después el envío completo añadiendo al Worker privado la variable de texto `FULL_CONTACT_EMAIL_FROM` con un instante UTC futuro en formato `AAAA-MM-DDTHH:mm:ssZ`. Comprobar que la versión con la variable está activa antes de ese instante. Conservar ese valor en despliegues posteriores para que los reintentos usen el mismo contenido y la misma clave de idempotencia.

Las consultas recibidas a partir de ese instante se envían en texto plano al mismo buzón, con el correo del contacto en «Responder a» cuando corresponde a una dirección simple. Los registros anteriores conservan el formato de aviso original. No hay que migrar D1 ni reenviar consultas existentes.
