const http = require("http");

function reply(res, code, text) {
  res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}

http.createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/send") return reply(res, 200, "Contact server is running.");
  let body = "";
  req.on("data", chunk => {
    body += chunk;
    if (body.length > 10000) req.destroy();
  });
  req.on("end", async () => {
    const form = new URLSearchParams(body);
    const name = form.get("name"), email = form.get("email"), message = form.get("message");
    if (!name || !email || !message) return reply(res, 400, "Please go back and fill in all three boxes.");
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "onboarding@resend.dev",
          to: process.env.TO_EMAIL,
          reply_to: email,
          subject: "New message from your website",
          text: "Name: " + name + "\nEmail: " + email + "\n\n" + message
        })
      });
      if (!r.ok) throw new Error(await r.text());
      reply(res, 200, "Thanks! Your message was sent. Press back to return to the website.");
    } catch (err) {
      console.error(err);
      reply(res, 500, "Sorry, your message was not sent. Please try again later.");
    }
  });
}).listen(process.env.PORT || 3000);
