# Node 26 is the current LTS line. The exact version is pinned, so the image
# does not change when a new Node release comes out.
FROM node:26.15.0-alpine

ENV NODE_ENV=production
WORKDIR /app

# Dependency files first: this layer is cached until package.json or
# package-lock.json changes, so editing the source does not reinstall.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Then the source code (see .dockerignore for what is left out).
COPY . .

# The image contains no .env file: Docker Compose supplies the variables.
# The app runs as the unprivileged "node" user of the base image, not root.
USER node

EXPOSE 3000
CMD ["node", "server.js"]
