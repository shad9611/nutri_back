# Integración del flujo de dietas

## Estado inicial

La rama de integración local parte de origin/integration/flujo-dietas-main, que coincide con main en la copia local. La comparación usa las referencias locales disponibles, sin actualizar referencias remotas.

| Repositorio | Solo main | Solo flujo-dietas-nuevo |
| --- | ---: | ---: |
| Backend | 54 | 4 |
| Web | 8 | 5 |

## Compatibilidad

- El backend existente utiliza NestJS 11, TypeORM 0.3, MySQL y Redis. Se conserva su arquitectura y su gestor pnpm.
- El frontend utiliza Next.js 14 y React 18. Se conservarán las rutas y componentes existentes al incorporar el editor.
- La rama de origen modifica dependencias, módulos y migraciones históricas. La integración debe mantener las versiones y migraciones de main y adaptar los cambios de forma incremental.
- Hay nombres de migración con timestamps coincidentes entre las ramas. Las migraciones nuevas requieren una secuencia compatible con main.
- El cálculo nutricional, el catálogo y la planificación tienen dependencias entre sí. Se incorporarán en piezas verificables antes de conectar la interfaz.

## Plan

1. Incorporar cálculos nutricionales independientes y sus pruebas.
2. Reconciliar catálogo y planificación con las entidades y módulos actuales.
3. Preparar migraciones nuevas y validar sobre una base de prueba representativa.
4. Documentar contratos del backend antes de adaptar el editor web.
5. Validar la interfaz con pruebas de navegador y revisar cada repositorio antes de preparar sus PR.

## Guías consultadas

- create-a-backend recomienda conservar el framework existente. Se mantiene NestJS y el despliegue actual.
- vercel-react-best-practices y web-design-guidelines están disponibles globalmente. Se aplicarán al editor web.
- webapp-testing está disponible globalmente y dispone del auxiliar with_server.py.
- La configuración global de skills declara scope global. No se copian skills al repositorio.

## Validación inicial

La compilación del backend con pnpm run build terminó correctamente. No se ha validado una base de datos ni un flujo integrado.

## Estado de la integración parcial

Se incorporaron las entidades y migraciones nuevas del catálogo y la planificación, el lector paginado del catálogo, el adaptador SMAE configurable, los contratos de comidas y los cálculos de nutrientes y macronutrientes. El estado draft se añadió conservando active como valor predeterminado para los consumidores existentes.

Los servicios nuevos están registrados como proveedores internos. Todavía no se ha integrado el controlador de planificación ni se han publicado rutas nuevas. El editor web permanece sin cambios. La integración completa requiere resolver las partes pendientes del flujo y validar los contratos entre repositorios.

Se ejecutaron la compilación, las pruebas unitarias de los servicios y DTO nuevos, y ESLint sobre los archivos nuevos de producción. Las migraciones no se ejecutaron contra MySQL. Antes de desplegarlas se requiere una base de prueba representativa y un respaldo. No se han creado PR ni publicado ramas.
