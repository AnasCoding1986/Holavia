import { describe, it, expect } from "vitest";
import { validateContact, usableAccessKey, buildPayload } from "@/lib/contact-form";
const ok = { name: "Ana", email: "ana@example.com", message: "Hello there friend" };
describe("contact form rules", () => {
  it("accepts valid input", () => expect(validateContact(ok)).toEqual({}));
  it("requires name, max 80", () => {
    expect(validateContact({ ...ok, name: " " }).name).toBeTruthy();
    expect(validateContact({ ...ok, name: "a".repeat(81) }).name).toBeTruthy();
    expect(validateContact({ ...ok, name: "a".repeat(80) }).name).toBeUndefined();
  });
  it("requires a valid email", () => expect(validateContact({ ...ok, email: "nope" }).email).toBeTruthy());
  it("message 10–2000", () => {
    expect(validateContact({ ...ok, message: "a".repeat(9) }).message).toBeTruthy();
    expect(validateContact({ ...ok, message: "a".repeat(2001) }).message).toBeTruthy();
    expect(validateContact({ ...ok, message: "a".repeat(2000) }).message).toBeUndefined();
  });
  it("placeholder or missing key hides the form", () => {
    expect(usableAccessKey(undefined)).toBeNull();
    expect(usableAccessKey("PASTE_KEY_HERE")).toBeNull();
    expect(usableAccessKey("abc")).toBe("abc");
  });
  it("payload has fixed subject and sender", () => {
    const p = buildPayload("k", ok);
    expect(p.subject).toBe("New message from Holavia");
    expect(p.from_name).toBe("Holavia website");
  });
});
