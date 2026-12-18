
import { describe, it, expect } from "vitest";
import { ConflictError, NotFoundError, ValidationError } from "../../src/errors.ts";

describe("Error classes", () => {
  it("exposes expected HTTP status codes and names", () => {
    const v = new ValidationError("bad input");
    expect(v.status).toBe(400);
    expect(v.name).toBe("ValidationError");

    const n = new NotFoundError("missing");
    expect(n.status).toBe(404);
    expect(n.name).toBe("NotFoundError");

    const c = new ConflictError("conflict");
    expect(c.status).toBe(409);
    expect(c.name).toBe("ConflictError");
  });
});