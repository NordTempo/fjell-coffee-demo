const http = require("node:http");
const fs = require("node:fs");
const { Pool } = require("pg");
const page = fs.readFileSync(__dirname + "/index.html");
const port = process.env.PORT || 8080;
// Orders are stored in Postgres from this release on.
if (!process.env.DATABASE_URL) {
  console.error("Error: DATABASE_URL is not set");
  process.exit(1);
}
const db = new Pool({ connectionString: process.env.DATABASE_URL });

// Order tracking: where an order is on its way. Returns null for an unknown id;
// eta and carrier are null until the order has a shipment.
async function track(id) {
  const { rows } = await db.query("SELECT id, status, shipment FROM orders WHERE id = $1", [id]);
  const order = rows[0];
  if (!order) return null;
  return { id: order.id, status: order.status, eta: order.shipment?.eta ?? null, carrier: order.shipment?.carrier ?? null };
}

http.createServer(async (req, res) => {
  const m = req.url.match(/^\/track\/(\d+)$/);
  if (!m) {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(page);
  }
  try {
    const order = await track(Number(m[1]));
    res.writeHead(order ? 200 : 404, { "content-type": "application/json" });
    res.end(order ? JSON.stringify(order) : '{"error":"not found"}');
  } catch (err) {
    console.error(err.stack);
    res.writeHead(500, { "content-type": "application/json" });
    res.end('{"error":"internal"}');
  }
}).listen(port, () => console.log(`shop listening on :${port}`));
