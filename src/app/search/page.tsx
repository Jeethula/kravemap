import React from "react";
import { auth } from "@/lib/auth";
import { ExploreClient } from "@/components/explore/ExploreClient";

export default async function SearchPage() {
  const session = await auth();
  return <ExploreClient currentUser={session?.user ?? null} />;
}
