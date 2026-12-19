import { createApi } from "../server/api.mjs";
const api = createApi();
export const config = { maxDuration: 60 };
export default function handler(req, res) {
  return api(req, res, () => {
    res.statusCode = 404;
    res.end(JSON.stringify("Not found"));
  });
}
