import { getDatabase } from "@/server/db/database";
import { routeApiRequest } from "@/server/http/api-router";

export const runtime="nodejs";
export const dynamic="force-dynamic";

type Context={params:Promise<{segments:string[]}>};
async function handler(request:Request,context:Context){return routeApiRequest(request,(await context.params).segments,getDatabase());}
export {handler as GET,handler as POST,handler as PATCH,handler as PUT,handler as DELETE};

