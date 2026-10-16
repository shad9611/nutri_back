<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ yarn install
```

## Compile and run the project

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

## Run tests

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

# nutri_back

## Perfil, contraseña y almacenamiento de imágenes

La API almacena los avatares en el endpoint S3 de SeaweedFS. Configura
`STORAGE_ENABLED`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`,
`STORAGE_BUCKET` y `STORAGE_REGION` en el entorno de la API. Si API y SeaweedFS
están en la misma red de Docker, usa el nombre del servicio de SeaweedFS como
host (por ejemplo, `http://seaweedfs:8333`); si ejecutas la API fuera de Docker,
usa el puerto publicado en el host (por ejemplo, `http://localhost:8333`).
Para ejecutar la API sin un servicio de almacenamiento (por ejemplo, en Railway
para pruebas), configura `STORAGE_ENABLED=false`. En ese modo no se intenta
conectar al iniciar, no se generan URLs de avatar y la carga de avatares responde
con `503 Service Unavailable`. Por defecto, el almacenamiento está habilitado.
Al iniciar, la API comprueba el bucket y lo crea si SeaweedFS indica que aún no
existe. Con `STORAGE_ENABLED=true`, SeaweedFS debe estar disponible antes de
iniciar la API.

Endpoints autenticados (requieren `Authorization: Bearer <token>`):

- `POST /api/v1/users/me/avatar`: multipart/form-data con el campo `avatar`;
  acepta JPG, PNG o WEBP hasta 5 MB.
- `PATCH /api/v1/users/me/password`: JSON con `currentPassword` y
  `newPassword` (mínimo 6 caracteres).
- `DELETE /api/v1/users/me`: JSON con `currentPassword`; elimina la cuenta
  lógicamente y borra su avatar del almacenamiento.

El endpoint de avatar y `GET /api/v1/users/:id` devuelven `avatarUrl`, una URL
firmada de corta duración. Aplica las migraciones de la base de datos antes de
usar los endpoints; en particular, la migración `AddAvatarKeyToUsers` añade la
columna que relaciona al usuario con el objeto de SeaweedFS.

## Planeación nutricional de dietas

La migración `CreateDietNutritionFlow` agrega el catálogo normalizado de
alimentos, variantes, nutrientes, fuentes, porciones y equivalentes, además de
las líneas de alimentos de las comidas, objetivos nutricionales y snapshots de
nutrientes. Reutiliza `diets`, `diet_meals` y `patient_nutrition_config`; los
productos y valores de SMAE no se precargan. Antes de habilitar equivalentes,
importa una edición identificada y verificada de la fuente correspondiente.

Endpoints nuevos (respuestas bajo la envoltura habitual `{ success, data }`):

- `GET /api/v1/food-groups`
- `GET /api/v1/foods?search=&groupId=`
- `GET /api/v1/foods/:id/variants`
- `GET /api/v1/foods/:id/nutrients`
- `GET /api/v1/foods/:id/portions`
- `GET /api/v1/exchange-systems` y `GET /api/v1/exchange-systems/:id/exchanges`
- `GET /api/v1/food-exchanges/:id/items`
- `POST /api/v1/diets/:dietId/meals/:mealId/items`
- `PATCH|DELETE /api/v1/diet-meal-items/:id`
- `GET /api/v1/diets/:dietId/nutrition-summary`
- `PUT /api/v1/diets/:dietId/nutrition-targets`
- `GET|POST /api/v1/patients/:patientId/access`
- `DELETE /api/v1/patients/:patientId/access/:professionalUserId`
- `PUT /api/v1/patients/:patientId/access/owner`

Una línea se registra en gramos, con una porción registrada o con un elemento
de una edición de equivalentes publicada. Si la variante tiene composición de
varias fuentes, la solicitud debe indicar `nutritionSourceId`; no se mezclan
fuentes. Los aportes se guardan como snapshots transaccionales para conservar
el historial aunque cambie el catálogo. El resumen presenta los aportes
disponibles y los objetivos guardados, pero no asigna tolerancias clínicas ni
calcula porcentajes energéticos: ambas políticas requieren definición del
producto/profesionales. La edición de líneas solo está permitida mientras la
dieta está activa.

Aplica la migración con `npm run migration:run` después de respaldar/revisar la
base objetivo. Los endpoints de catálogo son de consulta; el catálogo debe
cargarse mediante un proceso de importación controlado con procedencia
verificada.

Las rutas de pacientes, planeación, configuración nutricional, historial y
progreso requieren JWT y validan el vínculo del usuario con el paciente. Quien
crea un paciente queda como propietario; propietario/editor pueden modificar y
lector solo consultar. Solo el propietario comparte o revoca accesos. Para
transferir la propiedad, usa `PUT /api/v1/patients/:patientId/access/owner`;
el propietario anterior queda como editor.

La migración de permisos no asigna propietarios a pacientes existentes.
Importa previamente un mapeo explícito `patientId → professionalUserId` con
exactamente un propietario por paciente. Los registros no mapeados quedan
inaccesibles mediante las rutas protegidas; no se concede acceso masivo por
defecto.

## Swagger UI

En entornos distintos de producción, Swagger UI está disponible en
`/api/docs` y el documento OpenAPI en `/api/docs-json`. Inicia sesión con
`POST /api/v1/auth/login`, copia el JWT y selecciónalo en **Authorize** para
probar las rutas protegidas. El esquema Swagger genera sus campos a partir de
los DTOs y sus validaciones.
