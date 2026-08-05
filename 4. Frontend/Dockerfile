# Build stage
FROM node:20-alpine AS build
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application
COPY . .

# Set build arguments for API URLs so Vite bakes them into the static files
ARG VITE_API_URL
ARG VITE_EVENTOS_API_URL
ARG VITE_RESERVAS_API_URL
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_EVENTOS_API_URL=$VITE_EVENTOS_API_URL
ENV VITE_RESERVAS_API_URL=$VITE_RESERVAS_API_URL

# Build the app for production
RUN npm run build

# Serve stage using Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html

# Expose Nginx default port
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
