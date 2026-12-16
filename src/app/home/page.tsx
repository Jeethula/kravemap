import React from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HomeFeedClient } from "@/components/feed/HomeFeedClient";

export default async function HomePage() {
  const session = await auth();
  let unreadNotifications = 0;

  if (session?.user?.id) {
    unreadNotifications = await prisma.notification.count({
      where: { recipientId: session.user.id, readAt: null },
    });
  }

  return (
    <HomeFeedClient
      currentUser={session?.user ?? null}
      unreadNotifications={unreadNotifications}
    />
  );
}
