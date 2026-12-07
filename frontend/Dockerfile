FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# NEXT_PUBLIC_* vars are inlined into the browser bundle at BUILD time, so the
# API base must be supplied here (docker-compose.prod.yml passes it as a build arg).
ARG NEXT_PUBLIC_API_URL=https://pcea-connect.com
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
# Production images never show the built-in sample content.
ARG NEXT_PUBLIC_DEMO_MODE=false
ENV NEXT_PUBLIC_DEMO_MODE=$NEXT_PUBLIC_DEMO_MODE
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev
EXPOSE 3000
CMD ["npm", "start"]
