# Multi-stage Dockerfile for Google Cloud Run static SPA deployment
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

FROM nginx:alpine AS runner

# Configure Nginx for SPA routing on Cloud Run PORT (defaults to 8080)
RUN printf 'server {\n\
  listen ${PORT};\n\
  server_name _;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/templates/default.conf.template

COPY --from=builder /app/dist /usr/share/nginx/html

ENV PORT=8080
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
