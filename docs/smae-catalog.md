# Catálogo SMAE y captura manual

NutriTrack permite registrar alimentos manualmente sin un servicio externo. Para habilitar la búsqueda SMAE, define `SMAE_API_URL` en el entorno de la API con la URL base de tu servicio y reinicia la API. Si se ejecuta en Docker, pasa la variable al contenedor `api` de Compose.

## Contrato del servicio externo

El adaptador usa las rutas `/api/v1/editions`, `/api/v1/food-groups`, `/api/v1/food-subgroups`, `/api/v1/foods` y `/api/v1/foods/:foodId/nutritional-data`. Las listas pueden ser arreglos o incluir `items`, `results`, `editions` o `foods` dentro de `data`.

Los registros de listas requieren `id` y `name` o `foodName`. Los alimentos pueden incluir `groupId` y `subgroupId`. Los identificadores de edición, alimento, grupo y porción deben ser UUID.

La composición requiere `foodId` y `portions`, cada una con `portion.id`, `portion.netWeightG` y `values`. Los valores numéricos conocidos deben incluir energía en kcal, proteínas, carbohidratos y lípidos en gramos. El adaptador reconoce los códigos `energy_kcal`, `protein_g`, `carbohydrate_g` y `fat_g` y algunos nombres equivalentes con unidad explícita. Se interpreta que los valores corresponden al peso neto de esa porción. Confirma ese contrato con el servicio SMAE de tu edición antes de usar los datos clínicamente.

## Clasificación y uso

Ejecuta las migraciones TypeORM. En Catálogo de alimentos o al agregar un alimento a una comida, selecciona **Buscar en SMAE**. En la primera importación, elige el grupo local correspondiente. NutriTrack guarda la relación entre los identificadores externos y los grupos locales por edición, junto con el alimento y la porción de origen. Una segunda importación del mismo alimento y edición reutiliza el registro local.

Si SMAE no está configurado, no responde o carece de composición completa, utiliza **Alta manual**. Sus datos quedan identificados como captura manual. La búsqueda manual y el catálogo local siguen disponibles sin SMAE.
