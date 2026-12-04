FROM node:24-alpine AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV LEFTHOOK=0
RUN corepack enable
WORKDIR /usr/src/app

FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .

FROM deps AS development

CMD ["pnpm", "run", "start:dev"]

FROM deps AS migrator

CMD ["sh", "-c", "pnpm migration:up && pnpm seed"]

FROM deps AS build

RUN pnpm run build
RUN pnpm prune --prod

FROM node:24-alpine AS production

ARG GIT_SHA=unknown

WORKDIR /usr/src/app
ENV NODE_ENV=production
ENV GIT_SHA=${GIT_SHA}
COPY --chown=node:node --from=build /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=build /usr/src/app/dist ./dist
USER node
CMD ["node", "dist/main.js"]
