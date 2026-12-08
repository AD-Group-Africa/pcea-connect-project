plugins {
    id("org.springframework.boot") version "3.2.0"
    id("io.spring.dependency-management") version "1.1.4"
    kotlin("jvm") version "1.9.21"
    kotlin("plugin.spring") version "1.9.21"
    kotlin("plugin.jpa") version "1.9.21"
}
group = "ke.pcea"
version = "0.0.1-SNAPSHOT"
repositories { mavenCentral() }
dependencies {
    runtimeOnly("com.h2database:h2")
    implementation("com.twilio.sdk:twilio:10.1.0")
    implementation("org.springframework.boot:spring-boot-starter-web")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("com.fasterxml.jackson.module:jackson-module-kotlin")
    implementation("org.jetbrains.kotlin:kotlin-reflect")
    // Self-hosted QR rendering for the membership credential (replaces third-party
    // api.qrserver.com image generation; member ids must not leave our infrastructure).
    implementation("com.google.zxing:core:3.5.3")
    implementation("io.jsonwebtoken:jjwt-api:0.12.3")
    runtimeOnly("io.jsonwebtoken:jjwt-impl:0.12.3")
    runtimeOnly("io.jsonwebtoken:jjwt-jackson:0.12.3")
    // Schema migration: Flyway owns the schema going forward. Legacy databases created by
    // Hibernate ddl-auto are baselined at V043 (application.yml) and receive V044+; fresh
    // databases run the full V015+ chain (V016 self-creates users; V046 adds the remaining
    // pre-Flyway foundational tables idempotently).
    implementation("org.flywaydb:flyway-core")
    runtimeOnly("org.postgresql:postgresql")
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.testcontainers:testcontainers:1.21.4")
    testImplementation("org.testcontainers:postgresql:1.21.4")
    testImplementation("org.testcontainers:junit-jupiter:1.21.4")
}
kotlin { compilerOptions { freeCompilerArgs.add("-Xjsr305=strict") } }
tasks.withType<Test> {
    useJUnitPlatform()
    // Forward the Docker-gated Postgres migration flag to the forked test JVM
    // (run: gradlew test -Dpostgres.tests=true - requires a running Docker daemon).
    systemProperty("postgres.tests", System.getProperty("postgres.tests") ?: "false")
}


