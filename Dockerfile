# Stage 1: Build the Frontend
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# Stage 2: Build the Backend
FROM node:20-alpine AS server-builder
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install
COPY server/ ./
RUN npm run build

# Stage 3: Final Production Image
FROM node:20-alpine
WORKDIR /app

# Copy the built server
COPY --from=server-builder /app/server ./server
# Copy the built client dist folder into the server's expected location
COPY --from=client-builder /app/client/dist ./client/dist

WORKDIR /app/server
RUN npm install --production

# Expose the port your server uses
EXPOSE 5001

# Start the server
CMD ["npm", "start"]
