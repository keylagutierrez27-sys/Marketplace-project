import {createTutoring} from '../modules/tutoring/application/tutoring.js';
import type {TutoringRepository} from '../modules/tutoring/application/tutoring.js';
import {createSupabaseTutoring} from '../modules/tutoring/infrastructure/supabase-tutoring.js';
import {createTutoringRouter} from '../modules/tutoring/presentation/tutoring-routes.js';
import {createAdministration} from '../modules/administration/application/administration.js';
import type {AdministrationRepository} from '../modules/administration/application/administration.js';
import {createSupabaseAdministration} from '../modules/administration/infrastructure/supabase-administration.js';
import {exportAdministration} from '../modules/administration/infrastructure/xlsx-report.js';
import {createAdministrationRouter} from '../modules/administration/presentation/administration-routes.js';
import {createIncidents} from '../modules/trust/application/incidents.js';
import type {IncidentRepository} from '../modules/trust/application/incidents.js';
import {createSupabaseIncidents} from '../modules/trust/infrastructure/supabase-incidents.js';
import {createIncidentRouter} from '../modules/trust/presentation/incident-routes.js';
import {createReviews} from '../modules/trust/application/reviews.js';
import type {ReviewRepository} from '../modules/trust/application/reviews.js';
import {createSupabaseReviews} from '../modules/trust/infrastructure/supabase-reviews.js';
import {createReviewRouter} from '../modules/trust/presentation/review-routes.js';
import {createPublicCatalogCache} from '../modules/catalog/infrastructure/public-catalog-cache.js';
import {createOperations} from '../modules/agreements/application/operations.js';
import type {OperationRepository} from '../modules/agreements/application/operations.js';
import {createSupabaseOperations} from '../modules/agreements/infrastructure/supabase-operations.js';
import {createOperationRouter} from '../modules/agreements/presentation/operation-routes.js';
import {createNotices} from '../modules/notifications/application/notices.js';
import type {NoticeRepository} from '../modules/notifications/application/notices.js';
import {createSupabaseNotices} from '../modules/notifications/infrastructure/supabase-notices.js';
import {createNoticeRouter} from '../modules/notifications/presentation/notice-routes.js';
import {createProfiles} from '../modules/users/application/profiles.js';
import type {ProfileRepository} from '../modules/users/application/profiles.js';
import {createSupabaseProfiles} from '../modules/users/infrastructure/supabase-profiles.js';
import {createProfileRouter} from '../modules/users/presentation/profile-routes.js';
import {createReceiver} from '../modules/payments/application/receiver.js';
import type {ReceiverRepository} from '../modules/payments/application/receiver.js';
import {createSupabaseReceiver} from '../modules/payments/infrastructure/supabase-receiver.js';
import {createReceiverRouter} from '../modules/payments/presentation/receiver-routes.js';
import express from 'express';
import {developmentCors} from './development-cors.js';
import type { Router } from 'express';
import { createAccess } from '../modules/users/public.js';
import type { AccessPorts } from '../modules/users/application/access-ports.js';
import { createSupabaseAccess } from '../modules/users/infrastructure/supabase-access.js';
import { createSessionRouter, createBusinessGuard } from '../modules/users/presentation/session-routes.js';
import { createProductCases } from '../modules/catalog/public.js';
import { createPublicProductCases } from '../modules/catalog/application/public-products.js';
import type { PublicProductRepository } from '../modules/catalog/application/public-products.js';
import { createSupabasePublicProducts, createPublicCatalogClient } from '../modules/catalog/infrastructure/supabase-public-products.js';
import type { ProductRepository } from '../modules/catalog/application/products.js';
import type { CatalogCache } from '../modules/catalog/application/catalog-cache.js';
import { createSupabaseProducts } from '../modules/catalog/infrastructure/supabase-products.js';
import { createCatalogCache } from '../modules/catalog/infrastructure/catalog-cache.js';
import { createProductRouter } from '../modules/catalog/presentation/product-routes.js';
import { createSendRequest, createDecideRequest, createReadRequests } from '../modules/agreements/public.js';
import type { RequestRepository } from '../modules/agreements/application/request-ports.js';
import { createSupabaseRequests } from '../modules/agreements/infrastructure/supabase-requests.js';
import { createRequestRouter } from '../modules/agreements/presentation/request-routes.js';
import { createRequestSupabaseClient } from '../shared/infrastructure/supabase-client.js';
import type { SupabaseRequestConfiguration } from '../shared/infrastructure/supabase-client.js';
import { noStore, notFound, httpErrors } from '../shared/presentation/http-errors.js';

export interface ApiDependencies {
  access: AccessPorts;
  profiles?: ProfileRepository;
  receiver?: ReceiverRepository;
  notices?:NoticeRepository;
  operations?:OperationRepository;
  reviews?:ReviewRepository;
  incidents?:IncidentRepository;
  administration?:AdministrationRepository;
  tutoring?:TutoringRepository;
  products: ProductRepository;
  publicProducts: PublicProductRepository;
  requests: RequestRepository;
}

// Lazy per-request clients preserve the actor JWT and never read environment files.
export function createApiDependencies(configuration: SupabaseRequestConfiguration, transport: { fetch?: typeof globalThis.fetch } = {}): ApiDependencies {
  const clientForJwt = (jwt: string) => createRequestSupabaseClient(configuration, jwt, transport);
  return {
    // M01 intentionally exposes a small SDK facade; avoid expanding Supabase's
    // recursive query generics through that structural interface.
    access: createSupabaseAccess(clientForJwt as unknown as Parameters<typeof createSupabaseAccess>[0]),
    profiles: createSupabaseProfiles(jwt => jwt ? clientForJwt(jwt) : createPublicCatalogClient(configuration, undefined, transport.fetch)),
    receiver: createSupabaseReceiver(clientForJwt),
    notices:createSupabaseNotices(clientForJwt),
    operations:createSupabaseOperations(clientForJwt),
    incidents:createSupabaseIncidents(clientForJwt),
    tutoring:createSupabaseTutoring(jwt=>jwt?clientForJwt(jwt):createPublicCatalogClient(configuration,undefined,transport.fetch)),
    administration:createSupabaseAdministration(jwt=>jwt?clientForJwt(jwt):createPublicCatalogClient(configuration,undefined,transport.fetch)),
    reviews:createSupabaseReviews(jwt=>jwt?clientForJwt(jwt):createPublicCatalogClient(configuration,undefined,transport.fetch)),
    products: createSupabaseProducts(clientForJwt),
    publicProducts: createSupabasePublicProducts(() => createPublicCatalogClient(configuration, undefined, transport.fetch)),
    requests: createSupabaseRequests(clientForJwt),
  };
}

export function createApp(dependencies?: ApiDependencies, docs?: Router, options: { catalogCache?: CatalogCache | null; developmentOrigins?: readonly string[] } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(noStore);
  if(options.developmentOrigins?.length)app.use('/api/v1',developmentCors(options.developmentOrigins));
  app.use(express.json({ limit: '64kb' }));
  if (docs) app.use(docs);

  // Technical liveness only: does not claim database connectivity or readiness.
  app.get('/api/v1/health', (_request, response) => {
    response.set('Cache-Control', 'no-store').json({ status: 'ok' });
  });

  // No-argument form deliberately retains the isolated technical health smoke.
  // The local server always supplies the real infrastructure dependencies.
  if (dependencies) {
    const access = createAccess(dependencies.access);
    const guard = createBusinessGuard(access);
    // Local mode keeps its cache. Worker composition can explicitly bypass it
    // until coordination across isolates is implemented and verified.
    const cache = options.catalogCache === null ? undefined
      : options.catalogCache ?? createCatalogCache({ namespace: 'catalog:local:v1' });
    const products = createProductCases(access, dependencies.products, cache);
    app.use('/api/v1', createSessionRouter(access));
    if(dependencies.tutoring)app.use('/api/v1',createTutoringRouter(createTutoring(access,dependencies.tutoring),guard));
    if(dependencies.administration)app.use('/api/v1',createAdministrationRouter(createAdministration(access,dependencies.administration,exportAdministration,()=>products.invalidateCatalog()),guard));
    if(dependencies.incidents)app.use('/api/v1',createIncidentRouter(createIncidents(access,dependencies.incidents),guard));
    if(dependencies.reviews)app.use('/api/v1',createReviewRouter(createReviews(access,dependencies.reviews),guard));
    if(dependencies.operations)app.use('/api/v1',createOperationRouter(createOperations(access,dependencies.operations),guard));
    if(dependencies.notices)app.use('/api/v1',createNoticeRouter(createNotices(access,dependencies.notices),guard));
    if(dependencies.profiles)app.use('/api/v1',createProfileRouter(createProfiles(access,dependencies.profiles),guard));
    if(dependencies.receiver)app.use('/api/v1',createReceiverRouter(createReceiver(access,dependencies.receiver),guard));
    app.use('/api/v1', createProductRouter({ cases: products, publicCases: createPublicProductCases(cache ? createPublicCatalogCache(dependencies.publicProducts,()=>cache.generation()) : dependencies.publicProducts), guard }));
    app.use('/api/v1', createRequestRouter({
      send: createSendRequest(access, products, dependencies.requests),
      decide: createDecideRequest(access, dependencies.requests),
      reads: createReadRequests(access, dependencies.requests), guard,
    }));
  }
  app.use(notFound);
  app.use(httpErrors);

  return app;
}
