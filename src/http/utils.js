export async function readJson(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  if (!data) return {};
  return JSON.parse(data);
}

export function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

export function getBearer(req) {
  const auth = req.headers.authorization || '';
  const [type, token] = auth.split(' ');
  return type === 'Bearer' ? token : null;
}
