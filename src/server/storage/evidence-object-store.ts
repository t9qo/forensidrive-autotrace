export interface StoredEvidenceObject {
  key: string;
  sizeBytes: number;
  sha256: string;
  detectedMimeType: string;
  provider: string;
}

export interface EvidenceObjectStore {
  put(bytes:Uint8Array):Promise<StoredEvidenceObject>;
  read(key:string):Promise<Uint8Array>;
  remove(key:string):Promise<void>;
}

/** Contract implemented by a future AWS SDK / MinIO adapter. */
export interface S3CompatibleEvidenceObjectStore extends EvidenceObjectStore {
  readonly bucket:string;
}

