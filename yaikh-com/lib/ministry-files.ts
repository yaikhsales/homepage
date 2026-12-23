/* Ministry Tasks files: the bytes only (Mongo GridFS bucket `ministry_files`). Who owns a file, which version is the
 * current one and who may open it is decided in lib/ministry-tasks.ts and the API routes. */
import { GridFSBucket, ObjectId, type Db } from "mongodb";
import { Readable } from "stream";

const bucket = (db: Db) => new GridFSBucket(db, { bucketName: "ministry_files" });

export async function putBytes(db: Db, bytes: Buffer, name: string, type: string): Promise<string> {
  const up = bucket(db).openUploadStream(name, { metadata: { at: new Date(), contentType: type, scope: "demo", page: "ministry-tasks" } });
  await new Promise<void>((resolve, reject) => { up.on("finish", () => resolve()); up.on("error", reject); up.end(bytes); });
  return String(up.id);
}
export async function streamOf(db: Db, id: string): Promise<ReadableStream | null> {
  if (!ObjectId.isValid(id)) return null;
  const f = await bucket(db).find({ _id: new ObjectId(id) }).next();
  return f ? (Readable.toWeb(bucket(db).openDownloadStream(f._id)) as ReadableStream) : null;
}
export async function dropBytes(db: Db, id: string) {
  if (ObjectId.isValid(id)) await bucket(db).delete(new ObjectId(id)).catch(() => {});
}
