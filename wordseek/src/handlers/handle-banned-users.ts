import { Composer } from "grammy";

import { db } from "../config/db";

const composer = new Composer();

composer.on("message", async (ctx, next) => {
  const isUserBanned = await db
    .selectFrom("bannedUsers")
    .selectAll()
    .where("userId", "=", ctx.from.id.toString())
    .executeTakeFirst();

  if (!isUserBanned) return await next();

  const banMessage =
    "⚠️ You have been banned from bot for cheating using automated scripts!";

  if (ctx.chat.type === "private") {
    return ctx.reply(banMessage);
  } else {
    const me = ctx.me.id.toString();

    const botMentioned =
      ctx.message.reply_to_message?.from?.id.toString() === me;

    if (botMentioned) {
      return ctx.reply(banMessage);
    }
  }
});

export const handleBannedUsers = composer;
