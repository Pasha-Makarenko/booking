FROM node:24-alpine AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV LEFTHOOK=0
RUN corepack enable
WORKDIR /usr/src/app

FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/password-hasher/package.json packages/password-hasher/package.json
RUN pnpm install --frozen-lockfile
COPY . .

FROM deps AS development

CMD ["pnpm", "run", "start:dev"]

FROM deps AS migrator

CMD ["sh", "-c", "pnpm migration:up && pnpm seed"]

FROM deps AS build

RUN pnpm run build
RUN CI=true pnpm prune --prod

FROM node:24-alpine AS production

ARG GIT_SHA=unknown

WORKDIR /usr/src/app
ENV NODE_ENV=production
ENV GIT_SHA=${GIT_SHA}
COPY --chown=node:node --from=build /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=build /usr/src/app/dist ./dist
COPY --chown=node:node --from=build /usr/src/app/packages/password-hasher/package.json ./packages/password-hasher/package.json
COPY --chown=node:node --from=build /usr/src/app/packages/password-hasher/dist ./packages/password-hasher/dist
COPY --chown=node:node sql ./sql
COPY --chown=node:node scripts/entrypoint.sh ./scripts/entrypoint.sh
USER node
ENTRYPOINT ["sh", "scripts/entrypoint.sh"]
