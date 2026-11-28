FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
COPY service/package.json ./service/
RUN npm install --omit=dev --no-audit --no-fund || true

COPY . .

ENV NODE_ENV=production
ENV PORT=8080
ENV XUPER_FFMPEG_PATH=ffmpeg

EXPOSE 8080

CMD ["node", "server.js"]
