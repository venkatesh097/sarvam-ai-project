FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

# Route Maven Central through Google Cloud's mirror to avoid shared-IP 429s
RUN mkdir -p /root/.m2 && printf '%s\n' '<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://maven.apache.org/SETTINGS/1.0.0 https://maven.apache.org/xsd/settings-1.0.0.xsd"><mirrors><mirror><id>gcs-maven-central</id><name>Google Cloud Maven Central Mirror</name><url>https://maven-central.storage-download.googleapis.com/maven2</url><mirrorOf>central</mirrorOf></mirror></mirrors></settings>' > /root/.m2/settings.xml

COPY pom.xml .
COPY src ./src
RUN mvn -B -s /root/.m2/settings.xml -Daether.connector.basic.threads=2 -Dmaven.artifact.threads=2 -Daether.connector.http.retryHandler.count=5 package -DskipTests

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/target/core-backend-0.0.1-SNAPSHOT.jar /app/app.jar
EXPOSE 8080

# Cap JVM RAM for Render's 512 MB free tier & bind to Render's dynamic $PORT
ENTRYPOINT ["sh", "-c", "exec java -XX:MaxRAMPercentage=65.0 -XX:+UseSerialGC -Dserver.port=${PORT:-8080} -jar /app/app.jar"]
