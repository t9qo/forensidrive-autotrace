import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {afterEach,describe,expect,it} from "vitest";
import {LocalEvidenceStore,detectMimeType} from "./local-evidence-store";

const roots:string[]=[];
afterEach(async()=>{for(const root of roots.splice(0))await rm(root,{recursive:true,force:true});});
describe("local evidence object store",()=>{
  it("uses opaque keys and returns identical bytes",async()=>{const root=await mkdtemp(join(tmpdir(),"forensidrive-test-"));roots.push(root);const store=new LocalEvidenceStore(root);const bytes=new Uint8Array([0x25,0x50,0x44,0x46,1,2,3]);const stored=await store.put(bytes);expect(stored.key).not.toContain("evidence.pdf");expect(stored.detectedMimeType).toBe("application/pdf");expect([...await store.read(stored.key)]).toEqual([...bytes]);});
  it("rejects traversal keys",async()=>{const root=await mkdtemp(join(tmpdir(),"forensidrive-test-"));roots.push(root);const store=new LocalEvidenceStore(root);await expect(store.read("../secret")).rejects.toThrow(/Invalid storage key/);});
  it("sniffs common types instead of trusting filenames",()=>{expect(detectMimeType(new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))).toBe("image/png");});
});
