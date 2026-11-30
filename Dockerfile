# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies first for better layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy application source (no .env required)
COPY . .

ARG VITE_OTP_API_BASE_URL=""
ENV VITE_OTP_API_BASE_URL=$VITE_OTP_API_BASE_URL

RUN npm run build

# Runtime stage
FROM nginx:1.27-alpine

# Remove default nginx static files and config so our app is always served
RUN rm -rf /usr/share/nginx/html/* /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
