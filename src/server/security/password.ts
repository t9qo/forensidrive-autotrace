import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from "node:crypto";
const KEY_LENGTH = 64;
const N = 1 << 15;
const R = 8;
const P = 1;

function derive(password:string,salt:Buffer,NValue:number,rValue:number,pValue:number):Promise<Buffer>{
  return new Promise((resolve,reject)=>nodeScrypt(password,salt,KEY_LENGTH,{N:NValue,r:rValue,p:pValue,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key)));
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 1024) throw new TypeError("Password must be 12 to 1024 characters");
  const salt = randomBytes(16);
  const derived = await derive(password,salt,N,R,P);
  return `scrypt$v1$${N}$${R}$${P}$${salt.toString("base64url")}$${derived.toString("base64url")}`;
}

export async function verifyPassword(password: string, encoded: string): Promise<boolean> {
  const [algorithm, version, n, r, p, saltText, hashText] = encoded.split("$");
  if (algorithm !== "scrypt" || version !== "v1" || !saltText || !hashText) return false;
  if(Number(n)!==N||Number(r)!==R||Number(p)!==P)return false;
  const expected = Buffer.from(hashText, "base64url");
  if (expected.length !== KEY_LENGTH) return false;
  const derived = await derive(password,Buffer.from(saltText,"base64url"),Number(n),Number(r),Number(p));
  return timingSafeEqual(expected, derived);
}

export async function consumePasswordVerificationCost(password:string):Promise<void>{
  await derive(password,Buffer.alloc(16,0),N,R,P);
}
