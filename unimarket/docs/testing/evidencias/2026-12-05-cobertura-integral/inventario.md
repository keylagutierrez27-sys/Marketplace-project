# Inventario estático integral

No ejecuta aplicaciones ni servicios. Un handler o una ruta no acreditan persistencia, montaje ni aceptación remota.

Controles JSX: 285. Declaraciones de rutas: 19.

## Módulos y todos sus archivos

### administration

- apps/api/src/modules/administration/application/.gitkeep: empty
- apps/api/src/modules/administration/domain/.gitkeep: empty
- apps/api/src/modules/administration/infrastructure/.gitkeep: empty
- apps/api/src/modules/administration/presentation/.gitkeep: empty
- apps/api/src/modules/administration/public.ts: placeholder_or_metadata
- apps/api/src/modules/administration/README.md: documentation

### agreements

- apps/api/src/modules/agreements/application/.gitkeep: empty
- apps/api/src/modules/agreements/application/decide-request.ts: implementation_or_contract
- apps/api/src/modules/agreements/application/read-requests.ts: implementation_or_contract
- apps/api/src/modules/agreements/application/request-ports.ts: implementation_or_contract
- apps/api/src/modules/agreements/application/send-request.ts: implementation_or_contract
- apps/api/src/modules/agreements/domain/.gitkeep: empty
- apps/api/src/modules/agreements/domain/purchase-request.ts: implementation_or_contract
- apps/api/src/modules/agreements/infrastructure/.gitkeep: empty
- apps/api/src/modules/agreements/infrastructure/supabase-requests.ts: implementation_or_contract
- apps/api/src/modules/agreements/presentation/.gitkeep: empty
- apps/api/src/modules/agreements/presentation/request-routes.ts: implementation_or_contract
- apps/api/src/modules/agreements/public.ts: implementation_or_contract
- apps/api/src/modules/agreements/README.md: documentation

### catalog

- apps/api/src/modules/catalog/application/.gitkeep: empty
- apps/api/src/modules/catalog/application/catalog-cache.ts: implementation_or_contract
- apps/api/src/modules/catalog/application/product-search.ts: implementation_or_contract
- apps/api/src/modules/catalog/application/products.ts: implementation_or_contract
- apps/api/src/modules/catalog/application/public-products.ts: implementation_or_contract
- apps/api/src/modules/catalog/domain/.gitkeep: empty
- apps/api/src/modules/catalog/domain/product.ts: implementation_or_contract
- apps/api/src/modules/catalog/infrastructure/.gitkeep: empty
- apps/api/src/modules/catalog/infrastructure/catalog-cache.ts: implementation_or_contract
- apps/api/src/modules/catalog/infrastructure/supabase-products.ts: implementation_or_contract
- apps/api/src/modules/catalog/infrastructure/supabase-public-products.ts: implementation_or_contract
- apps/api/src/modules/catalog/presentation/.gitkeep: empty
- apps/api/src/modules/catalog/presentation/product-routes.ts: implementation_or_contract
- apps/api/src/modules/catalog/public.ts: implementation_or_contract
- apps/api/src/modules/catalog/README.md: documentation

### notifications

- apps/api/src/modules/notifications/application/.gitkeep: empty
- apps/api/src/modules/notifications/application/notices.ts: implementation_or_contract
- apps/api/src/modules/notifications/domain/.gitkeep: empty
- apps/api/src/modules/notifications/domain/notice.ts: implementation_or_contract
- apps/api/src/modules/notifications/infrastructure/.gitkeep: empty
- apps/api/src/modules/notifications/infrastructure/supabase-notices.ts: implementation_or_contract
- apps/api/src/modules/notifications/presentation/.gitkeep: empty
- apps/api/src/modules/notifications/presentation/notice-routes.ts: implementation_or_contract
- apps/api/src/modules/notifications/public.ts: placeholder_or_metadata
- apps/api/src/modules/notifications/README.md: documentation

### payments

- apps/api/src/modules/payments/application/.gitkeep: empty
- apps/api/src/modules/payments/application/receiver.ts: implementation_or_contract
- apps/api/src/modules/payments/domain/.gitkeep: empty
- apps/api/src/modules/payments/domain/receiver.ts: implementation_or_contract
- apps/api/src/modules/payments/infrastructure/.gitkeep: empty
- apps/api/src/modules/payments/infrastructure/supabase-receiver.ts: implementation_or_contract
- apps/api/src/modules/payments/presentation/.gitkeep: empty
- apps/api/src/modules/payments/presentation/receiver-routes.ts: implementation_or_contract
- apps/api/src/modules/payments/public.ts: placeholder_or_metadata
- apps/api/src/modules/payments/README.md: documentation

### trust

- apps/api/src/modules/trust/application/.gitkeep: empty
- apps/api/src/modules/trust/domain/.gitkeep: empty
- apps/api/src/modules/trust/infrastructure/.gitkeep: empty
- apps/api/src/modules/trust/presentation/.gitkeep: empty
- apps/api/src/modules/trust/public.ts: placeholder_or_metadata
- apps/api/src/modules/trust/README.md: documentation

### tutoring

- apps/api/src/modules/tutoring/application/.gitkeep: empty
- apps/api/src/modules/tutoring/domain/.gitkeep: empty
- apps/api/src/modules/tutoring/infrastructure/.gitkeep: empty
- apps/api/src/modules/tutoring/presentation/.gitkeep: empty
- apps/api/src/modules/tutoring/public.ts: placeholder_or_metadata
- apps/api/src/modules/tutoring/README.md: documentation

### users

- apps/api/src/modules/users/application/.gitkeep: empty
- apps/api/src/modules/users/application/access-ports.ts: implementation_or_contract
- apps/api/src/modules/users/application/get-session.ts: implementation_or_contract
- apps/api/src/modules/users/application/profiles.ts: implementation_or_contract
- apps/api/src/modules/users/domain/.gitkeep: empty
- apps/api/src/modules/users/domain/actor.ts: implementation_or_contract
- apps/api/src/modules/users/domain/profile.ts: implementation_or_contract
- apps/api/src/modules/users/infrastructure/.gitkeep: empty
- apps/api/src/modules/users/infrastructure/supabase-access.ts: implementation_or_contract
- apps/api/src/modules/users/infrastructure/supabase-profiles.ts: implementation_or_contract
- apps/api/src/modules/users/presentation/.gitkeep: empty
- apps/api/src/modules/users/presentation/profile-routes.ts: implementation_or_contract
- apps/api/src/modules/users/presentation/session-routes.ts: implementation_or_contract
- apps/api/src/modules/users/public.ts: implementation_or_contract
- apps/api/src/modules/users/README.md: documentation

## Declaraciones de rutas

- POST /api/v1/requests — apps/api/src/modules/agreements/presentation/request-routes.ts
- GET /api/v1/requests — apps/api/src/modules/agreements/presentation/request-routes.ts
- GET /api/v1/requests/:id — apps/api/src/modules/agreements/presentation/request-routes.ts
- POST /api/v1/requests/:id/decision — apps/api/src/modules/agreements/presentation/request-routes.ts
- GET /api/v1/my/products — apps/api/src/modules/catalog/presentation/product-routes.ts
- GET /api/v1/my/products/:id — apps/api/src/modules/catalog/presentation/product-routes.ts
- POST /api/v1/products/:id/availability — apps/api/src/modules/catalog/presentation/product-routes.ts
- PATCH /api/v1/products/:id — apps/api/src/modules/catalog/presentation/product-routes.ts
- POST /api/v1/products — apps/api/src/modules/catalog/presentation/product-routes.ts
- GET /api/v1/products — apps/api/src/modules/catalog/presentation/product-routes.ts
- GET /api/v1/products/:id — apps/api/src/modules/catalog/presentation/product-routes.ts
- GET /api/v1/notifications — apps/api/src/modules/notifications/presentation/notice-routes.ts
- POST /api/v1/notifications/:id/read — apps/api/src/modules/notifications/presentation/notice-routes.ts
- GET /api/v1/me/payment-settings — apps/api/src/modules/payments/presentation/receiver-routes.ts
- PATCH /api/v1/me/payment-settings — apps/api/src/modules/payments/presentation/receiver-routes.ts
- GET /api/v1/profiles/:id — apps/api/src/modules/users/presentation/profile-routes.ts
- GET /api/v1/me/profile — apps/api/src/modules/users/presentation/profile-routes.ts
- PATCH /api/v1/me/profile — apps/api/src/modules/users/presentation/profile-routes.ts
- GET /api/v1/session — apps/api/src/modules/users/presentation/session-routes.ts

## Controles

| Archivo:línea | Tipo | Eventos | Destino | Revisión |
| --- | --- | --- | --- | --- |
| apps/web/src/app/App.tsx:80 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/app/App.tsx:83 | a | onClick | true | inspect_handler_and_backend |
| apps/web/src/app/App.tsx:89 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/app/App.tsx:89 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/app/App.tsx:89 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/app/App.tsx:89 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:15 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:20 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:22 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:24 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:24 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:25 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/access/AccessView.tsx:27 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:27 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:27 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:28 | summary |  | false | inspect_handler_and_backend |
| apps/web/src/features/access/AccessView.tsx:29 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:26 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:27 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:28 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:28 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:29 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/access/PublicAccountFlow.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/access/PublicAccountFlow.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:31 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:31 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:31 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/catalog/CatalogView.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:32 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:34 | summary |  | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:34 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:35 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:36 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:37 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:38 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:39 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/catalog/CatalogView.tsx:39 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:41 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:41 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:42 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:43 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:46 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:48 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/CatalogView.tsx:48 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/OwnedProducts.tsx:19 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/OwnerImages.tsx:9 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/OwnerImages.tsx:9 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductDetail.tsx:20 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductDetail.tsx:22 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductDetail.tsx:22 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:76 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:80 | textarea | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:81 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:87 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:87 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:87 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/catalog/ProductForm.tsx:90 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/ProductForm.tsx:92 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/PublishLayout.tsx:5 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/PublishLayout.tsx:35 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/catalog/StorageImages.tsx:17 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceAccount.tsx:54 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:57 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:57 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:57 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:84 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:84 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:84 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:84 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:84 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceAccount.tsx:95 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:95 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceAccount.tsx:137 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:25 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:31 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | summary |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:71 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:73 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:73 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:73 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:73 | select |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:73 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:73 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:74 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:75 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:75 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:75 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:75 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:75 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:75 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperienceOperations.tsx:89 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:96 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:96 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:96 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperienceOperations.tsx:96 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:18 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:46 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:47 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:47 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:47 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperiencePublic.tsx:47 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:48 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:48 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:48 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:48 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:48 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/ExperiencePublic.tsx:48 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:49 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:49 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:83 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:83 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:83 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/ExperiencePublic.tsx:83 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/LocalImages.tsx:9 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/LocalImages.tsx:15 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | select |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | textarea |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:22 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/PaymentPanel.tsx:24 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:24 | input |  | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentPanel.tsx:24 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/PaymentPanel.tsx:24 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentReport.tsx:2 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentSettings.tsx:13 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentSettings.tsx:13 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentSettings.tsx:13 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentSettings.tsx:13 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/PaymentSettings.tsx:13 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/RemoteAccount.tsx:24 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:26 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:26 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:26 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:26 | textarea | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:26 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/RemoteAccount.tsx:26 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:35 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:35 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:35 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:35 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteAccount.tsx:35 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/features/experience/RemoteAccount.tsx:35 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/experience/RemoteNotifications.tsx:12 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestAction.tsx:18 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestAction.tsx:20 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestAction.tsx:20 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestDetail.tsx:27 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestDetail.tsx:27 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestDetail.tsx:35 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestDetail.tsx:35 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/features/requests/RequestsView.tsx:39 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountMenu.tsx:9 | summary |  | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountMenu.tsx:9 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountNavigation.tsx:7 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountNavigation.tsx:7 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountNavigation.tsx:7 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountNavigation.tsx:10 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/shared/AccountNavigation.tsx:28 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:17 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:83 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:90 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:109 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:117 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:134 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:142 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/AgreementsFrame.tsx:159 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:225 | form | onSubmit | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:230 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:237 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/ui/ported/CatalogView.tsx:274 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | summary |  | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:294 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:299 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:316 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:321 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:339 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:358 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:378 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:394 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:402 | input | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:413 | summary |  | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:413 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:413 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:415 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:422 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:451 | select | onChange | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:469 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:490 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:507 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:507 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:507 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/CatalogView.tsx:507 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/ListingCard.tsx:87 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/ListingDetailFrame.tsx:11 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/ListingDetailFrame.tsx:15 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:57 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:71 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:92 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:107 | button | onKeyDown, onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:137 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:150 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:166 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:175 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/Navbar.tsx:189 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/NavigationBridge.tsx:12 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/NavigationBridge.tsx:12 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/NotificationsFrame.tsx:10 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/NotificationsFrame.tsx:26 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/NotificationsFrame.tsx:56 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/NotificationsFrame.tsx:62 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/OwnPublicationsFrame.tsx:11 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/OwnPublicationsFrame.tsx:23 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/OwnPublicationsFrame.tsx:54 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/OwnPublicationsFrame.tsx:60 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/OwnPublicationsFrame.tsx:61 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/PaymentRegisterFrame.tsx:6 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/ProfileFrame.tsx:25 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/ProfileFrame.tsx:64 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/RequestsFrame.tsx:12 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/RequestsFrame.tsx:21 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/RequestsFrame.tsx:79 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/RequestsFrame.tsx:93 | button |  | false | check_form_submit_or_blocked |
| apps/web/src/ui/ported/RequestsFrame.tsx:103 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/RequestsFrame.tsx:114 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/RequestsFrame.tsx:121 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/SddPortalView.tsx:10 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/SddPortalView.tsx:33 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/SddPortalView.tsx:101 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/SddPortalView.tsx:112 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/SddPortalView.tsx:124 | button | onClick | false | inspect_handler_and_backend |
| apps/web/src/ui/ported/SlotsSelector.tsx:3 | button | onClick | false | inspect_handler_and_backend |
