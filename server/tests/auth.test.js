import { describe, it, expect } from "vitest";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

describe("Authentication & Token Integrity Suite", () => {
    const JWT_SECRET = "super_secure_test_secret_key_123";

    it("should correctly sign and verify a token with expiration", () => {
        const userId = "user_64f1b2c3d4e5f6a7b8c9d0e1";
        const token = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: "7d" });

        expect(token).toBeDefined();
        expect(typeof token).toBe("string");

        const decoded = jwt.verify(token, JWT_SECRET);
        expect(decoded.id).toBe(userId);
        expect(decoded.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
    });

    it("should reject a forged token signed with an invalid secret", () => {
        const forgedToken = jwt.sign({ id: "hacker" }, "wrong_secret");
        expect(() => jwt.verify(forgedToken, JWT_SECRET)).toThrow();
    });

    it("should hash passwords securely and verify matches", async () => {
        const rawPassword = "StrongPassword@2025";
        const hashedPassword = await bcrypt.hash(rawPassword, 10);

        expect(hashedPassword).not.toBe(rawPassword);
        const isMatch = await bcrypt.compare(rawPassword, hashedPassword);
        expect(isMatch).toBe(true);

        const isWrongMatch = await bcrypt.compare("WrongPassword", hashedPassword);
        expect(isWrongMatch).toBe(false);
    });

    it("should validate email format properly", () => {
        const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        expect(isValidEmail("test@example.com")).toBe(true);
        expect(isValidEmail("user.name+tag@domain.co.uk")).toBe(true);
        expect(isValidEmail("invalid-email")).toBe(false);
        expect(isValidEmail("user@.com")).toBe(false);
        expect(isValidEmail("@domain.com")).toBe(false);
    });
});
