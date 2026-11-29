FROM node:22 AS frontend
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM eclipse-temurin:21-jdk
WORKDIR /app

COPY backend/src ./backend/src
COPY backend/lib ./backend/lib
COPY database-template.json ./database-template.json

RUN mkdir -p backend/out data
RUN javac -cp "backend/lib/*" -d backend/out backend/src/com/retrace/*.java

COPY --from=frontend /app/dist ./dist

EXPOSE 8080

CMD ["java", "-cp", "backend/out:backend/lib/*", "com.retrace.ReTraceApplication"]