FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5004
ENV PORT=5004
CMD ["node", "index.js"]
