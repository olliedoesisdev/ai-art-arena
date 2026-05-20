import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const emails = [
  {
    to: "jamalachtoun@gmail.com",
    subject: "One more thing — check this on a real screen",
    html: `
      <p>Julian — one more thing. The best experience is on a full size screen, desktop or laptop. That's where it really looks good. Check it out there first.</p>
      <p>That said, take a look on your phone too — hopefully it works just as well. LOL, fingers crossed.</p>
      <p><strong><a href="https://olliedoesis.dev/contests">olliedoesis.dev/contests</a></strong></p>
      <p>— Ollie</p>
    `,
  },
  {
    to: "lachtoun@proton.me",
    subject: "One more thing — check this on a real screen",
    html: `
      <p>Hey Leila — one more thing. The best experience is on a full size screen, desktop or laptop. That's where it really shines. Make sure you check it out there.</p>
      <p>Also take a look on your phone — hopefully it looks just as good there too. LOL, we'll see!</p>
      <p><strong><a href="https://olliedoesis.dev/contests">olliedoesis.dev/contests</a></strong></p>
      <p>Love you,<br/>Ollie</p>
    `,
  },
  {
    to: "sigridwhite@gmail.com",
    subject: "One more thing — check this on a real screen",
    html: `
      <p>Hey Sig — one more thing. The best experience is on a full size screen, desktop or laptop. That's where the content really comes alive. Check it out there first.</p>
      <p>And then check it on your phone too — hopefully it works great there as well. LOL, fingers crossed!</p>
      <p><strong><a href="https://olliedoesis.dev/contests">olliedoesis.dev/contests</a></strong></p>
      <p>Love you,<br/>Ollie</p>
    `,
  },
  {
    to: "drhwhite@gmail.com",
    subject: "One more thing — check this on a real screen",
    html: `
      <p>Hi Mom — one more thing. The best experience is on a full size screen, your desktop or laptop. That's where it really looks the way I intended. Make sure you check it out there.</p>
      <p>And then take a look on your phone too — hopefully it looks just as good! LOL, we'll see.</p>
      <p><strong><a href="https://olliedoesis.dev/contests">olliedoesis.dev/contests</a></strong></p>
      <p>Love you,<br/>Ollie</p>
    `,
  },
];

for (const email of emails) {
  const { data, error } = await resend.emails.send({
    from: "Ollie <ollie@olliedoesis.dev>",
    to: email.to,
    subject: email.subject,
    html: email.html,
  });

  if (error) {
    console.error(`Failed to send to ${email.to}:`, error);
  } else {
    console.log(`Sent to ${email.to} — ID: ${data.id}`);
  }
}
