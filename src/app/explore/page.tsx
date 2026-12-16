import React from "react";
import { auth } from "@/lib/auth";
import { ExploreClient } from "@/components/explore/ExploreClient";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const session = await auth();
  const sp = await searchParams;
  return (
    <ExploreClient
      currentUser={session?.user ?? null}
      initialFilter={sp.filter}
    />
  );
}
