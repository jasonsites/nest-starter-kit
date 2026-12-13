FROM node:26-slim AS base
WORKDIR /home/node/app
COPY --chown=node:node package*.json ./

FROM base AS build
RUN npm ci
COPY --chown=node:node . .
RUN npm run build

FROM build AS dev
ENV NODE_ENV=development
RUN chown -R node:node dist && chown node:node .
USER node
EXPOSE 9000
CMD ["npm", "run", "start:dev"]

FROM base AS prod
ENV NODE_ENV=production
RUN npm ci --omit=dev
COPY --chown=node:node --from=build /home/node/app/dist ./dist
USER node
EXPOSE 9000
CMD ["node", "dist/main"]
