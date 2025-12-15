import express from "express";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const DIRECT_LINE_SECRET = process.env.DIRECT_LINE_SECRET;
const BOT_ID = process.env.BOT_ID;

let conversations = {};

app.post("/webhook", async (req, res) => {
  const message = req.body.message;
  if (!message || !message.text) {
    return res.send("ok");
  }

  const chatId = message.chat.id;
  const text = message.text;

  if (!conversations[chatId]) {
    const conv = await fetch("https://directline.botframework.com/v3/directline/conversations", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DIRECT_LINE_SECRET}`
      }
    }).then(r => r.json());
    conversations[chatId] = conv.conversationId;
  }

  const conversationId = conversations[chatId];

  await fetch(
    `https://directline.botframework.com/v3/directline/conversations/${conversationId}/activities`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${DIRECT_LINE_SECRET}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        type: "message",
        from: { id: chatId.toString() },
        text
      })
    }
  );

  const activities = await fetch(
    `https://directline.botframework.com/v3/directline/conversations/${conversationId}/activities`,
    {
      headers: {
        "Authorization": `Bearer ${DIRECT_LINE_SECRET}`
      }
    }
  ).then(r => r.json());

  const reply = activities.activities
    ?.reverse()
    ?.find(a => a.from?.id === BOT_ID && a.text)?.text;

  if (reply) {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: reply
      })
    });
  }

  res.send("ok");
});

app.listen(process.env.PORT || 3000);
