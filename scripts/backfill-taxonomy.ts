import fs from "node:fs";
import path from "node:path";
import { TRACK_SECTIONS, topicsForQuestion } from "../src/lib/taxonomy";
import type { TrackId } from "../src/lib/tracks";

type RawQuestion = {
  id: string;
  track: TrackId;
  section?: string;
  topics?: string[];
  [key: string]: unknown;
};

const RULES: Record<TrackId, Array<[RegExp, string]>> = {
  javascript: [
    [/^(js-typeof-null|js-coercion-rules|js-coercion-output|js-nan-quiz|js-equality|js-bigint|js-symbol|js-map-set-quiz|js-map-object-key-output)/, "js-basics"],
    [/^(js-hoisting-tdz|js-closures|js-closure-loop-output)/, "js-scope-closures"],
    [/^(js-arrow-functions|js-this-binding|js-call-apply-bind|js-this-arrow-output)/, "js-functions-this"],
    [/^(js-objects-copy-output|js-prototype-chain|js-prototype-quiz|js-classes-inheritance|js-private-fields|js-property-descriptors|js-structured-clone-vs-json)/, "js-objects-prototypes"],
    [/^(js-event-loop-architecture|js-microtasks-vs-macrotasks|js-queue-microtask|js-nexttick-vs-microtask|js-timers-ordering|js-background-tab-throttling|js-output-microtask-order|js-output-nexttick-order|js-output-nested-microtasks)/, "js-event-loop"],
    [/^(js-modules-|js-iterators-|js-generator-output)/, "js-modules-iterators"],
    [/^(js-error-handling|js-weakmap-weakset|js-memory-gc|js-proxy-reflect)/, "js-errors-memory"],
    [/^js-/, "js-async-promises"],
  ],
  typescript: [
    [/^(ts-structural-typing|ts-any-unknown-never-void|ts-union-intersection|ts-literal-as-const|ts-tuples-optional-rest|ts-enums-vs-unions)/, "ts-basics-types"],
    [/^(ts-narrowing|ts-type-assertions)/, "ts-narrowing"],
    [/^(ts-generics-basics|ts-keyof-k-extends|ts-variance|ts-generics-api-hooks)/, "ts-generics"],
    [/^(ts-conditional-infer|ts-distributive-conditional|ts-mapped-types|ts-template-literal-types)/, "ts-advanced-types"],
    [/^(ts-interface-vs-type|ts-extends-declaration-merging|ts-utility-types|ts-index-signatures-record|ts-satisfies)/, "ts-objects-utility"],
    [/^(ts-declaration-files|ts-modules-namespaces|ts-strict-flags|ts-7-native-compiler)/, "ts-config-runtime"],
    [/^(ts-react-props-events|ts-branded-types|ts-errors-unknown-catch)/, "ts-patterns-api"],
  ],
  browser: [
    [/^(web-render-critical-path|web-reflow-vs-repaint|web-containing-block-layers)/, "web-rendering"],
    [/^(web-event-|web-passive-listeners|web-dom-observers)/, "web-events-dom"],
    [/^(web-http-|web-https-tls)/, "web-http"],
    [/^(web-cookies-attributes|web-third-party-cookies|web-storage-comparison|web-privacy-kyc)/, "web-storage-privacy"],
    [/^(web-cors-|web-csp-clickjacking|web-xss|web-csrf|web-same-origin-policy|web-security-headers)/, "web-security"],
    [/^(web-fetch-abortcontroller|web-websocket-sse|web-web-workers|web-service-worker-cache)/, "web-network-realtime"],
    [/^(web-core-web-vitals|web-resource-loading|web-accessibility|web-bfcache)/, "web-performance-a11y"],
  ],
  react: [
    [/^(react-jsx|react-render-cycle|react-components-props|react-usestate$|react-usestate-functional-update|react-lists-keys)$/, "react-fundamentals"],
    [/^(react-useeffect-.*|react-strictmode-effects|react-useref|react-useref-vs-state|react-memo-usememo-usecallback|react-memo-trap|react-usereducer|react-usecontext-rerenders|react-useid|react-usesyncexternalstore|react-custom-hooks|react-rules-of-hooks|react-useeffectevent|react-output-effect-order)$/, "react-hooks"],
    [/^(react-controlled-uncontrolled|react-synthetic-events|react-error-boundaries|react-portals|react-quiz-error-boundaries|react-quiz-portals-events)$/, "react-forms-events"],
    [/^(react-automatic-batching|react-reconciliation-keys|react-quiz-batching|react-fiber-architecture|react-update-queue-lanes|react-rerender-causes|react-derived-state|react-performance-profiling|react-output-state-trap)$/, "react-rendering"],
    [/^(react-lazy-code-splitting|react-concurrent-rendering|react-start-transition|react-quiz-deferred-value|react-suspense-boundaries|react-use-hook|react-activity-component)$/, "react-concurrent"],
    [/^(react-rsc-server-client|react-quiz-rsc-props|react-server-actions-forms|react-hydration-mismatch)$/, "react-server"],
    [/^(react-a11y|react-compiler|react-state-placement|react-async-race-conditions|react-component-patterns|react-testing-rtl)$/, "react-patterns-quality"],
  ],
  nextjs: [
    [/^(next-app-vs-pages-router|next-file-conventions-layout-page|next-template-vs-layout|next-loading-error-not-found|next-params-searchparams-promise|next-link-prefetch-navigation|next-partial-prefetching)$/, "next-routing"],
    [/^(next-server-client-components|next-use-client-boundary|next-dynamic-rendering-connection|next-streaming-suspense|next-output-server-client)$/, "next-rendering"],
    [/^(next-fetching-data-rsc|next-cache-layers-16|next-use-cache-directive|next-revalidate-update-tag|next-cache-components-ppr|next-route-handler-caching)$/, "next-data-caching"],
    [/^(next-server-actions-basics|next-use-action-state|next-server-action-idempotency|next-route-handlers-vs-actions)$/, "next-mutations"],
    [/^(next-proxy-instead-of-middleware|next-auth-route-protection|next-server-actions-security|next-data-security-secrets)$/, "next-security-proxy"],
    [/^(next-metadata-seo|next-image-optimization|next-font-optimization|next-dynamic-import-code-splitting|next-static-export|next-self-hosting-standalone|next-observability-instrumentation)$/, "next-config-deploy"],
    [/^(next-testing-strategy|next-migration-pages-router|next-16-breaking-changes)$/, "next-migration-testing"],
  ],
  tailwind: [
    [/^(css-tailwind-utility-first|css-tailwind-source-scanning|css-tailwind-theme-tokens|css-tailwind-custom-utility-variant|css-tailwind-arbitrary-values)$/, "css-tailwind-core"],
    [/^(css-tailwind-cascade-layers|css-tailwind-apply-architecture|css-tailwind-output-cascade)$/, "css-cascade-layers"],
    [/^(css-tailwind-quiz-peer-group|css-modern-layout-fluid)$/, "css-layout"],
    [/^(css-tailwind-quiz-responsive|css-tailwind-container-queries)$/, "css-responsive"],
    [/^(css-tailwind-quiz-state-variants|css-modern-has-property-motion)$/, "css-modern-selectors"],
    [/^(css-tailwind-dark-mode|css-modern-quiz-color)$/, "css-visual-effects"],
    [/^(css-tailwind-output-dynamic-class|css-tailwind-rsc-ssr)$/, "css-tailwind-architecture"],
  ],
  nodejs: [
    [/^(node-vs-browser-event-loop|node-event-loop-phases|node-nexttick-microtasks|node-output-order-basic|node-libuv-threadpool|node-blocking-event-loop|node-output-order-io|node-global-process)$/, "node-runtime-event-loop"],
    [/^(node-esm-cjs-diff|node-esm-cjs-interop|node-quiz-type-stripping|node-quiz-exports-conditions|node-test-runner)$/, "node-modules-tooling"],
    [/^(node-eventemitter|node-error-handling|node-als-context|node-fetch-undici-abort)$/, "node-async-errors"],
    [/^(node-buffers|node-streams-types|node-quiz-streams-write|node-streams-large-files)$/, "node-buffers-streams"],
    [/^(node-http-timeouts-shutdown|node-http-error-handling|node-body-limit-quiz|node-sse-websocket-servers)$/, "node-fs-http"],
    [/^(node-worker-transfer-output|node-child-process-spawn|node-scaling-cluster-sticky)$/, "node-workers-scaling"],
    [/^(node-memory-leak-snapshots|node-weakref-finalization-quiz|node-profiling-diagnostics|node-security-prototype-redos|node-security-paths-secrets|node-architecture-layers-di|node-frameworks-quiz|node-logging-request-correlation|node-memory-cache-quiz|node-testing-services|node-circuit-breaker-degradation|node-jobs-bullmq-idempotency)$/, "node-performance-security"],
  ],
  backend: [
    [/^(api-http-message-headers|api-method-semantics|api-method-idempotency-quiz|api-status-codes|api-status-traps-quiz|api-rest-resource-naming|api-versioning-backcompat|api-problem-details|api-validation-trust-boundary|api-contracts-schema-first)$/, "api-http-rest"],
    [/^(api-pagination-filtering|api-idempotency-key-output|api-conditional-etag-quiz|api-caching-compression|api-rate-limiting-quiz|api-retries-timeouts|api-async-webhooks-realtime|api-file-upload)$/, "api-design-patterns"],
    [/^(api-authn-vs-authz|api-password-hashing|api-session-vs-jwt|api-client-token-storage|api-oauth2-oidc-sso)$/, "api-auth"],
    [/^(api-csrf-cors|api-rbac-abac-rebac|api-idor-bola|api-multi-tenancy-isolation|api-owasp-api-top10|api-sql-nosql-injection|api-mass-assignment|api-ssrf-safe-redirects|api-rate-limiting-stuffing|api-secrets-management)$/, "api-security"],
    [/^(api-queues-outbox-idempotency|api-redis-cache-invalidation)$/, "api-queues-caching"],
    [/^(api-observability|api-stateless-shutdown-scaling)$/, "api-observability-scale"],
    [/^api-rest-graphql-trpc-bff$/, "api-architecture"],
  ],
  databases: [
    [/^(db-relational-model-keys|db-left-join-count-output|db-joins-types|db-aggregates-group-by|db-nulls-order-by-quiz)$/, "db-sql-basics"],
    [/^(db-normal-forms|db-postgres-types|db-constraints-integrity)$/, "db-schema-design"],
    [/^(db-subqueries-exists|db-window-ranking-output|db-cte-recursive|db-window-frames|db-set-operations-quiz|db-upsert-returning|db-jsonb|db-arrays|db-dates-intervals|db-generate-series|db-distinct-on|db-pagination-keyset|db-n-plus-one|db-views-matviews|db-top-n-per-group|db-output-jsonb)$/, "db-sql-advanced"],
    [/^(db-btree-composite-index|db-partial-expression-indexes|db-index-not-used|db-index-types-vector|db-explain-analyze-plan|db-quiz-plan-reading|db-fulltext-search)$/, "db-indexes-plans"],
    [/^(db-quiz-isolation-anomalies|db-mvcc-vacuum-bloat|db-row-locks-optimistic-pessimistic|db-deadlocks-avoidance|db-transactions-savepoints-quiz)$/, "db-transactions"],
    [/^(db-connection-pooling-pgbouncer|db-replication-lag|db-sharding-partitioning-cap|db-zero-downtime-migrations|db-orm-n-plus-one-strategies|db-cache-patterns)$/, "db-scale-distributed"],
    [/^(db-output-redis-command|db-quiz-redis-eviction|db-redis-persistence-delivery|db-quiz-redlock|db-mongodb-embedding-vs-referencing|db-quiz-mongodb-query-model)$/, "db-redis-mongo"],
  ],
  architecture: [
    [/^(arch-solid-.*|arch-lsp-violation|arch-dry-kiss-yagni|arch-coupling-cohesion|arch-composition-vs-inheritance)$/, "arch-principles"],
    [/^(arch-factory-method-abstract-factory|arch-builder|arch-prototype|arch-singleton)$/, "arch-gof-creational"],
    [/^(arch-adapter-facade|arch-decorator-proxy|arch-composite|arch-bridge-strategy)$/, "arch-gof-structural"],
    [/^(arch-state-machine|arch-observer|arch-command|arch-chain-middleware|arch-template-method|arch-iterator|arch-visitor)$/, "arch-gof-behavioral"],
    [/^(arch-repository-unit-of-work|arch-dependency-injection|arch-retry-circuit-breaker|arch-outbox-idempotency|arch-saga-consistency|arch-cqrs-event-sourcing)$/, "arch-app-patterns"],
    [/^(arch-layered-hex-clean|arch-event-driven-sync-async|arch-monolith-microservices|arch-ddd-acl)$/, "arch-styles"],
    [/^(arch-api-evolution|arch-observability-by-design|arch-adr-design-answer)$/, "arch-integrations-decisions"],
  ],
  "system-design": [
    [/^(sd-design-interview-framework|sd-capacity-estimation-quiz|sd-storage-estimation-quiz|sd-capacity-output)$/, "sd-methodology"],
    [/^(sd-url-shortener|sd-news-feed|sd-nested-comments|sd-booking-system|sd-catalog-search|sd-cart-checkout)$/, "sd-web-products"],
    [/^(sd-realtime-chat|sd-collaborative-editor|sd-live-metrics-dashboard|sd-online-presence)$/, "sd-realtime-collab"],
    [/^(sd-activity-feed-analytics|sd-file-sync)$/, "sd-data-pipelines"],
    [/^(sd-multi-tenant-saas|sd-feature-flags|sd-rate-limiter)$/, "sd-platform-multitenant"],
    [/^(sd-file-upload-delivery|sd-notification-service|sd-link-preview)$/, "sd-media-messaging"],
  ],
  engineering: [
    [/^(qa-test-pyramid-trophy|qa-behavior-vs-implementation|qa-test-data-fixtures|qa-vitest-mocks-snapshots|qa-fake-timers-quiz|qa-coverage-quiz|qa-output-bad-test)$/, "qa-unit-integration"],
    [/^(qa-rtl-queries-userevent|qa-playwright-fixtures|qa-flaky-async-tests|qa-a11y-testing)$/, "qa-frontend-testing"],
    [/^(qa-contract-api-testing|qa-tdd)$/, "qa-api-contracts"],
    [/^(qa-ci-pipeline-stages|qa-github-actions-quiz|qa-output-bad-pipeline)$/, "qa-ci-pipelines"],
    [/^(qa-feature-flags-canary|qa-rollback-migrations|qa-docker-multistage|qa-12-factor-secrets|qa-supply-chain)$/, "qa-cd-release"],
    [/^qa-trunk-based-review$/, "qa-git-collaboration"],
    [/^(qa-observability-logs|qa-metrics-tracing|qa-slo-alerts|qa-incidents-postmortem)$/, "qa-observability"],
    [/^(qa-load-testing-k6|qa-cwv-budget-quiz)$/, "qa-performance-quality"],
  ],
  behavioral: [
    [/^(beh-tell-me-about-yourself|beh-questions-for-interviewer)$/, "beh-self-intro"],
    [/^(beh-hardest-project|beh-ambiguous-requirements|beh-legacy-tech-debt)$/, "beh-project-impact"],
    [/^(beh-conflict-with-colleague|beh-own-a-mistake|beh-production-incident|beh-saying-no-pushing-back)$/, "beh-conflicts-failures"],
    [/^(beh-deadline-prioritization|beh-mentoring-code-review|beh-learning-new-stack)$/, "beh-leadership-growth"],
  ],
  english: [
    [/^(en-present-.*|en-past-.*|en-future-forms)$/, "en-tenses"],
    [/^(en-modals-.*|en-conditionals-.*|en-polite-requests)$/, "en-modals-conditionals"],
    [/^(en-articles-it|en-countable-uncountable)$/, "en-nouns-articles"],
    [/^(en-prepositions-.*|en-linking-words|en-relative-clauses)$/, "en-prepositions-connectors"],
    [/^(en-passive-voice-tech|en-gerund-vs-infinitive|en-phrasal-verbs-debug|en-false-friends|en-comparatives)$/, "en-verb-patterns"],
    [/^(en-code-review-phrases|en-interview-clarification|en-small-talk-self-intro)$/, "en-interview-communication"],
    [/^(en-tech-vocabulary|en-pronunciation-stress)$/, "en-tech-usage"],
  ],
};

function sectionFor(question: RawQuestion): string {
  const rules = RULES[question.track];
  for (const [pattern, section] of rules) {
    if (pattern.test(question.id)) return section;
  }
  throw new Error(`No section rule for ${question.track}: ${question.id}`);
}

function main() {
  const dir = path.join(process.cwd(), "content", "questions");
  const files = fs.readdirSync(dir).filter((file) => file.endsWith(".json")).sort();
  const counts = new Map<string, number>();
  let updated = 0;

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const questions = JSON.parse(fs.readFileSync(fullPath, "utf8")) as RawQuestion[];
    for (const question of questions) {
      const section = sectionFor(question);
      if (!TRACK_SECTIONS[question.track].some((item) => item.id === section)) {
        throw new Error(`Unknown section ${section} for ${question.id}`);
      }
      if (question.section !== section) {
        question.section = section;
        updated += 1;
      }
      if (!question.topics || question.topics.length === 0) {
        question.topics = topicsForQuestion(question.track, section);
      }
      counts.set(`${question.track}/${section}`, (counts.get(`${question.track}/${section}`) ?? 0) + 1);
    }
    fs.writeFileSync(`${fullPath}`, `${JSON.stringify(questions, null, 2)}\n`);
  }

  console.log(`Backfilled section/topics for ${updated} questions (of ${files.length} files).`);
  let currentTrack = "";
  for (const [key, count] of [...counts.entries()].sort()) {
    const [track, section] = key.split("/");
    if (track !== currentTrack) {
      currentTrack = track;
      console.log(`\n${track}:`);
    }
    console.log(`  ${section.padEnd(32)} ${count}`);
  }
}

main();
