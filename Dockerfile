FROM node:24-slim
WORKDIR /app
ENV DATA_DIR=/data PORT=5000

# Install libraries first, so Docker can reuse this layer.
COPY package.json package-lock.json ./
RUN npm ci

COPY app/ app/
COPY tests/ tests/

# Run as the normal "node" user, who owns the data folder.
RUN mkdir /data && chown node /data
USER node

EXPOSE 5000
CMD ["node", "app/app.js"]
