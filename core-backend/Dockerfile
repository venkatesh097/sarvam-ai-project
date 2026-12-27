# Stage 1: Build the Spring Boot JAR using Maven + JDK 21
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Copy pom.xml first and download dependencies (faster rebuilds via Docker cache)
COPY pom.xml .
RUN mvn -B dependency:go-offline

# Copy source code and package the JAR
COPY src ./src
RUN mvn -B clean package -DskipTests

# Stage 2: Run the JAR in a tiny Java 21 runtime image
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080

# Cap JVM RAM for Render's 512 MB free tier & bind to Render's dynamic $PORT
ENTRYPOINT ["sh", "-c", "exec java -XX:MaxRAMPercentage=65.0 -XX:+UseSerialGC -Dserver.port=${PORT:-8080} -jar app.jar"]