# Stage 1: build the React app with Node.
# Node and npm are only needed here; they do not go into the final image.
FROM node:26.15.0-alpine AS build

WORKDIR /app

# Copy the dependency files first, so this layer stays cached
# while only the source code changes.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: serve the built files with nginx.
# Only the dist folder and our nginx.conf are copied from the project.
FROM nginx:1.30.9-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
