package com.sarvamenforcer.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Idempotent, non-breaking schema extension for local email/password accounts
 * on existing PostgreSQL databases (runs after Hibernate ddl-auto=update).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AuthSchemaInitializer implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    @Override
    public void run(ApplicationArguments args) {
        jdbcTemplate.execute("ALTER TABLE app_users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255)");
        jdbcTemplate.execute("ALTER TABLE app_users ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(16) NOT NULL DEFAULT 'google'");
        jdbcTemplate.execute("UPDATE app_users SET auth_provider = 'google' WHERE auth_provider IS NULL");
        jdbcTemplate.execute("CREATE UNIQUE INDEX IF NOT EXISTS ux_app_users_email_lower ON app_users (LOWER(email)) WHERE email IS NOT NULL");
        log.info("Verified app_users schema for google and local authentication.");
    }
}
