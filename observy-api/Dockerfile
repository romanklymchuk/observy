FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
RUN mkdir -p /app/data /app/uploads/photos /app/uploads/audio \
    && chown -R node:node /app
USER node
EXPOSE 4000
CMD ["node", "src/server.js"]
