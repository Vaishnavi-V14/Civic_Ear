# ---- build the static bundle ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY . .
ENV DISABLE_VISUAL_EDITS=true \
    DISABLE_EMERGENT_OVERLAY=true \
    DISABLE_HOT_RELOAD=true
RUN npx vite build

# ---- serve on :3000, proxy /api to the backend ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
