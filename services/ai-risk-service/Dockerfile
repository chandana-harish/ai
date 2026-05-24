FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 5003
ENV PORT=5003
CMD ["node", "index.js"]
