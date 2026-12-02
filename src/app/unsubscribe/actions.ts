"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyUnsubscribeToken } from "@/lib/unsubscribe";

async function setSubscribed(formData: FormData, subscribed: boolean): Promise<never> {
  const entryId = String(formData.get("e") ?? "");
  const token = String(formData.get("t") ?? "");
  if (!verifyUnsubscribeToken(entryId, token)) {
    redirect("/unsubscribe?invalid=1");
  }

  await prisma.waitlistEntry.updateMany({
    where: { id: entryId },
    data: { unsubscribedAt: subscribed ? null : new Date() },
  });

  const params = new URLSearchParams({ e: entryId, t: token, done: subscribed ? "resubscribed" : "unsubscribed" });
  redirect(`/unsubscribe?${params.toString()}`);
}

export async function unsubscribe(formData: FormData): Promise<void> {
  await setSubscribed(formData, false);
}

export async function resubscribe(formData: FormData): Promise<void> {
  await setSubscribed(formData, true);
}
