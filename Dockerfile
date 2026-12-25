FROM node:20-alpine
LABEL io.modelcontextprotocol.server.name="io.github.infobeingeniis-cpu/onomark"
WORKDIR /app
COPY package.json index.js ./
ENV NODE_ENV=production
CMD ["node", "index.js"]






