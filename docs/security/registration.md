# Registro público y provisión de roles

## Contrato del registro público

POST /api/v1/auth/register acepta únicamente los campos name, email y password.

El cliente no puede enviar role ni professionalLicense. El ValidationPipe global utiliza whitelist: true y forbidNonWhitelisted: true, por lo que las propiedades adicionales producen HTTP 400 en lugar de ser aceptadas silenciosamente.

El servicio asigna UserRole.CLIENT de forma explícita. Esta decisión se aplica también cuando el servicio es invocado desde otro componente interno: nunca toma el rol de los datos de registro.

## Roles privilegiados

No existe un endpoint público para crear usuarios NUTRITIONIST o ADMIN. La creación de esos perfiles debe implementarse como un flujo separado con autorización, validación de identidad/licencia cuando corresponda y auditoría.

Este cambio no incluye todavía un comando de bootstrap ni una operación administrativa para provisionar esos usuarios. No se deben asignar roles privilegiados mediante el registro público ni modificar cuentas existentes automáticamente.

## Compatibilidad

Los consumidores del endpoint deben dejar de enviar role y professionalLicense. Las cuentas creadas mediante el registro público serán clientes. La provisión de nutriólogos requiere un flujo específico antes de habilitar ese caso de uso.
