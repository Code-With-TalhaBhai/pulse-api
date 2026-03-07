# backend/Dockerfile
FROM node:20-alpine

# create app directory
WORKDIR /usr/src/app

# install dependencies first for caching
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# copy source
COPY src ./src

# copy any other root files if needed
# e.g. sql scripts, etc.

EXPOSE 3001

# environment variables expected:
#   DATABASE_URL
# run server in production mode by default
CMD ["node", "src/index.js"]
