import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HomeFeedClient } from "@/components/feed/HomeFeedClient";

export default async function HomePage() {
  const session = await auth();
  let unreadNotifications = 0;

  if (session?.user?.id) {
    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
      select: { onboardingCompletedAt: true },
    });
    if (!profile?.onboardingCompletedAt) {
      redirect("/onboarding");
    }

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
