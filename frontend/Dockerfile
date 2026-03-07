# frontend/Dockerfile
FROM node:20-alpine

# working directory
WORKDIR /usr/src/app

# install dependencies
COPY package.json package-lock.json* ./
RUN npm ci

# copy everything else
COPY . .

# build the Next.js app
RUN npm run build

# expose port
EXPOSE 3000

# start in production mode by default
CMD ["npm", "run", "start"]
