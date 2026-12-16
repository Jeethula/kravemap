import React from "react";
import { auth } from "@/lib/auth";
import { serverEnv } from "@/lib/env";
import { MapDiscoveryClient } from "@/components/map/MapDiscoveryClient";

export default async function MapPage() {
  const session = await auth();
  return (
    <MapDiscoveryClient
      currentUser={session?.user ?? null}
      mapStyleUrl={serverEnv.NEXT_PUBLIC_MAP_STYLE_URL}
    />
  );
}
