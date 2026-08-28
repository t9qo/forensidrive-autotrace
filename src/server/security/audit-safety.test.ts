import {describe,expect,it} from "vitest";
import {sanitizeAuditMetadata} from "./audit-safety";

describe("audit safety",()=>{it("removes credentials recursively",()=>{const value=sanitizeAuditMetadata({email:"a@example.com",password:"bad",nested:{apiKey:"secret",status:"ok"},authorization:"Bearer x"});expect(value).toEqual({email:"a@example.com",nested:{status:"ok"}});});});

