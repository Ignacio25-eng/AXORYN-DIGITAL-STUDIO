# Protección de contacto (preparada, no desplegada)
Se mantiene el formulario actual hasta completar y verificar la migración.
1. Crear widget Managed de Axoryn en Cloudflare, restringido al hostname definitivo.
2. Desplegar backend/contact-worker.mjs como Worker independiente. Configurar ALLOWED_ORIGINS con los orígenes HTTPS exactos y TURNSTILE_SECRET mediante secretos del Worker, nunca GitHub ni frontend.
3. Configurar CONTACT_DELIVERY_URL y CONTACT_DELIVERY_SECRET para un receptor autenticado que entregue o almacene el mensaje y confirme success:true. No usar FormSubmit público como receptor final si se quiere eliminar el bypass.
4. Configurar el frontend con la clave pública y la URL del Worker; usar action contact, enviar token, resetear tras cada intento. Retirar el endpoint anterior y desactivar su recepción para evitar bypass. Revisar privacidad de proveedores.
5. Activar límites de solicitudes en Cloudflare y probar token ausente, inválido, repetido, origen ajeno, fallo del receptor y envío legítimo. CORS no es autenticación.
No usar claves de Begoña ni datos reales en pruebas. No se ha desplegado ningún servicio ni se ha activado la protección.
