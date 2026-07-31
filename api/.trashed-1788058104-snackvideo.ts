import { downloadApiHandler } from "./_lib/cobalt";
export default async function handler(req: any, res: any) { await downloadApiHandler(req, res, "snackvideo"); }