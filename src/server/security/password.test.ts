import {describe,expect,it} from "vitest";
import {hashPassword,verifyPassword} from "./password";

describe("password hashing",()=>{
  it("uses salted scrypt hashes and verifies without storing plaintext",async()=>{
    const first=await hashPassword("Correct Horse Battery Staple 2026!");
    const second=await hashPassword("Correct Horse Battery Staple 2026!");
    expect(first).toMatch(/^scrypt\$v1\$/);expect(first).not.toBe(second);
    expect(first).not.toContain("Correct Horse");
    await expect(verifyPassword("Correct Horse Battery Staple 2026!",first)).resolves.toBe(true);
    await expect(verifyPassword("incorrect password",first)).resolves.toBe(false);
  });
  it("rejects weak bootstrap passwords",async()=>{await expect(hashPassword("too-short")).rejects.toThrow(/12/);});
});

