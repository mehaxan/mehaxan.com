import { defineRailway, github, project, service } from 'railway/iac';
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = 'web';
export default defineRailway(() => {
  const web = service('web', {
    source: github('mehaxan/mehaxan.com', { branch: 'main', checkSuites: true }),
    build: { buildCommand: 'pnpm build', buildEnvironment: 'V3', builder: 'RAILPACK' },
    start: 'node server/entry.mjs',
    healthcheck: '/',
    healthcheckTimeout: 60,
    replicas: { 'asia-southeast1-eqsg3a': 1 },
    domains: ['mehaxan.com'],
  });

  return project('portfolio', {
    variables: { managed: false },
    resources: [web],
  });
});
