import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { sha256 } from "../domain/evidence-integrity";
import type { EvidenceObjectStore, StoredEvidenceObject } from "./evidence-object-store";

export function detectMimeType(bytes:Uint8Array):string {
  const starts=(signature:number[])=>signature.every((value,index)=>bytes[index]===value);
  if(starts([0x25,0x50,0x44,0x46])) return "application/pdf";
  if(starts([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])) return "image/png";
  if(starts([0xff,0xd8,0xff])) return "image/jpeg";
  if(starts([0x50,0x4b,0x03,0x04])) return "application/zip";
  if(bytes.length>=12 && String.fromCharCode(...bytes.slice(4,8))==="ftyp") return "video/mp4";
  return "application/octet-stream";
}

export class LocalEvidenceStore implements EvidenceObjectStore {
  private readonly root:string;
  constructor(root:string){this.root=resolve(root);}
  private path(key:string):string {
    if(!/^[a-f0-9]{2}\/[a-f0-9-]{36}\.bin$/.test(key)) throw new TypeError("Invalid storage key");
    const candidate=resolve(this.root,key);
    if(!candidate.startsWith(`${this.root}${sep}`)) throw new Error("Storage path escapes root");
    return candidate;
  }
  async put(bytes:Uint8Array):Promise<StoredEvidenceObject>{
    const id=randomUUID(); const digest=sha256(bytes); const key=`${digest.slice(0,2)}/${id}.bin`;
    const finalPath=this.path(key); const temporary=`${finalPath}.${randomUUID()}.tmp`;
    await mkdir(dirname(finalPath),{recursive:true});
    await writeFile(temporary,bytes,{flag:"wx",mode:0o600});
    await rename(temporary,finalPath);
    return {key,sizeBytes:bytes.byteLength,sha256:digest,detectedMimeType:detectMimeType(bytes),provider:"local"};
  }
  async read(key:string):Promise<Uint8Array>{return readFile(this.path(key));}
  async remove(key:string):Promise<void>{await rm(this.path(key),{force:true});}
}

