import { describe, it, expect } from "vitest";
import {
  validateLoginInput,
  validateRegisterInput,
} from "../../src/validation/validators.ts";
import { ValidationError } from "../../src/errors.ts";
 
describe("validateRegisterInput", () => {
  it("нормалізує та повертає валідні дані реєстрації", () => {
    const res = validateRegisterInput({
      username: "  Danylo  ",
      email: "  Player@Example.COM  ",
      password: "strong-password-123",
    });
 
    expect(res).toEqual({
      username: "Danylo",
      email: "player@example.com",
      password: "strong-password-123",
    });
  });
 
  it("кидає ValidationError при некоректному username, email або паролі", () => {
    expect(() =>
      validateRegisterInput({
        username: "A",
        email: "player@example.com",
        password: "strong-password-123",
      }),
    ).toThrow(ValidationError);
 
    expect(() =>
      validateRegisterInput({
        username: "Danylo",
        email: "not-an-email",
        password: "strong-password-123",
      }),
    ).toThrow(ValidationError);
 
    expect(() =>
      validateRegisterInput({
        username: "Danylo",
        email: "player@example.com",
        password: "123",
      }),
    ).toThrow(ValidationError);
  });
});
 
describe("validateLoginInput", () => {
  it("нормалізує email та приймає валідні дані входу", () => {
    expect(
      validateLoginInput({
        email: "  User@Mail.UA ",
        password: "my-password",
      }),
    ).toEqual({
      email: "user@mail.ua",
      password: "my-password",
    });
  });
 
  it("кидає ValidationError при невалідному email або порожньому паролі", () => {
    expect(() =>
      validateLoginInput({ email: "invalid-email", password: "pw" }),
    ).toThrow(ValidationError);
 
    expect(() =>
      validateLoginInput({ email: "user@mail.ua", password: "" }),
    ).toThrow(ValidationError);
  });
});
 