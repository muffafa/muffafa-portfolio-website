// A stand-in for the Resend API used by the e2e tests (see playwright.config.ts).
// POST /emails records the email and answers like Resend does; GET /__emails
// lists what was received so tests can check what the contact form sent.
import http from "node:http";

const port = Number(process.env.MOCK_RESEND_PORT || 3211);
const emails = [];

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      if (req.method === "GET" && req.url === "/health") return json(res, 200, { ok: true });
      if (req.method === "GET" && req.url === "/__emails") return json(res, 200, emails);
      if (req.method === "POST" && req.url === "/emails") {
        const email = JSON.parse(body);
        const id = `mock-email-${emails.length + 1}`;
        emails.push({ id, ...email });
        return json(res, 200, { id });
      }
      json(res, 404, { message: `Mock Resend has no route for ${req.method} ${req.url}` });
    });
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`Mock Resend API listening on http://127.0.0.1:${port}`);
  });
