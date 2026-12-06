# MeetNear backend — multi-stage build.
# Build:  docker build -t meetnear-backend ./backend
# Run:    docker run -p 8080:8080 -e DB_HOST=… -e DB_PASSWORD=… -e JWT_SECRET=… meetnear-backend

FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
# Dependencies first so they're cached between builds when only code changes.
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -DskipTests && cp target/meetnear-backend-*.jar /src/app.jar

FROM eclipse-temurin:21-jre
RUN groupadd --system app && useradd --system --gid app --home /app app \
    && mkdir -p /app/media && chown -R app:app /app
WORKDIR /app
COPY --from=build --chown=app:app /src/app.jar app.jar
USER app
# Sized for small containers (e.g. Render's 512 MB free plan): heap ≤ 70% of the container, low-overhead GC,
# and exit on OOM so the platform restarts a clean process.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k -XX:+ExitOnOutOfMemoryError -XX:TieredStopAtLevel=1" \
    MEDIA_DIR=/app/media \
    PORT=8080
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
