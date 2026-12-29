package com.sarvamenforcer.service;

import org.springframework.stereotype.Component;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Pure JDK 21 password hashing utility using PBKDF2WithHmacSHA256.
 * Encoded format: pbkdf2-sha256$<iterations>$<saltBase64>$<hashBase64>
 */
@Component
public class PasswordHasher {

    public static final int DEFAULT_ITERATIONS = 210_000;
    public static final int SALT_BYTES = 16;
    public static final int KEY_BITS = 256;
    public static final int MIN_PASSWORD_LENGTH = 8;
    public static final int MAX_PASSWORD_LENGTH = 128;

    private static final String ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final String PREFIX = "pbkdf2-sha256";
    private static final int MAX_ALLOWED_ITERATIONS = 1_000_000;
    private static final int MIN_ALLOWED_ITERATIONS = 10_000;

    private final SecureRandom secureRandom = new SecureRandom();

    public String hash(String rawPassword) {
        if (!isAcceptablePassword(rawPassword)) {
            throw new IllegalArgumentException(
                    "Password must be 8 to 128 characters and cannot be blank."
            );
        }
        byte[] salt = new byte[SALT_BYTES];
        secureRandom.nextBytes(salt);
        byte[] derived = derive(rawPassword.toCharArray(), salt, DEFAULT_ITERATIONS, KEY_BITS);
        Base64.Encoder enc = Base64.getEncoder();
        return PREFIX + "$" + DEFAULT_ITERATIONS + "$"
                + enc.encodeToString(salt) + "$"
                + enc.encodeToString(derived);
    }

    public boolean verify(String rawPassword, String encodedHash) {
        if (rawPassword == null || rawPassword.isEmpty() || rawPassword.length() > MAX_PASSWORD_LENGTH) {
            return false;
        }
        if (encodedHash == null || encodedHash.isBlank()) {
            return false;
        }
        String[] parts = encodedHash.split("\\$");
        if (parts.length != 4 || !PREFIX.equals(parts[0])) {
            return false;
        }

        int iterations;
        try {
            iterations = Integer.parseInt(parts[1]);
        } catch (NumberFormatException ex) {
            return false;
        }
        if (iterations < MIN_ALLOWED_ITERATIONS || iterations > MAX_ALLOWED_ITERATIONS) {
            return false;
        }

        byte[] salt;
        byte[] expected;
        try {
            Base64.Decoder dec = Base64.getDecoder();
            salt = dec.decode(parts[2]);
            expected = dec.decode(parts[3]);
        } catch (IllegalArgumentException ex) {
            return false;
        }
        if (salt.length < 8 || expected.length < 16) {
            return false;
        }

        byte[] actual = derive(rawPassword.toCharArray(), salt, iterations, expected.length * 8);
        return MessageDigest.isEqual(expected, actual);
    }

    /**
     * Never trims passwords (spaces can be intentional).
     * Rejects null, blank/whitespace-only, shorter than 8, or longer than 128 chars.
     */
    public boolean isAcceptablePassword(String rawPassword) {
        if (rawPassword == null || rawPassword.isBlank()) {
            return false;
        }
        int len = rawPassword.length();
        return len >= MIN_PASSWORD_LENGTH && len <= MAX_PASSWORD_LENGTH;
    }

    private byte[] derive(char[] password, byte[] salt, int iterations, int keyBits) {
        PBEKeySpec spec = new PBEKeySpec(password, salt, iterations, keyBits);
        try {
            SecretKeyFactory factory = SecretKeyFactory.getInstance(ALGORITHM);
            return factory.generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("PBKDF2WithHmacSHA256 unavailable.", ex);
        } finally {
            spec.clearPassword();
        }
    }
}
