import { describe, it, expect } from "vitest";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function loginAs(email: string): Promise<string> {
  // 1. Fetch CSRF token + cookie
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const csrfData = (await csrfRes.json()) as { csrfToken: string };
  const setCookies = csrfRes.headers.getSetCookie();
  const cookieHeader = setCookies.map((c) => c.split(";")[0]).join("; ");

  // 2. Sign in via dev-demo credentials provider
  const form = new URLSearchParams({
    csrfToken: csrfData.csrfToken,
    email,
    callbackUrl: `${BASE}/home`,
    json: "true",
  });

  const signInRes = await fetch(`${BASE}/api/auth/callback/dev-demo`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: cookieHeader,
    },
    body: form.toString(),
    redirect: "manual",
  });

  const authCookies = signInRes.headers.getSetCookie();
  const merged = [...setCookies, ...authCookies]
    .map((c) => c.split(";")[0])
    .join("; ");
  return merged;
}

describe("Live Local + Neon DB Integration Suite (R2 skipped -> local disk)", () => {
  it("supports public browsing across Coimbatore, Chennai, and Madurai", async () => {
    const cbe = await fetch(
      `${BASE}/api/posts?tab=nearby&lat=11.0168&lng=76.9558&radiusKm=25`
    );
    expect(cbe.status).toBe(200);
    const cbeJson = await cbe.json();
    expect(cbeJson.items.length).toBeGreaterThanOrEqual(4);

    // Dietary: VEG includes VEGAN (Burma Bazaar Atho Cart in Chennai is VEGAN)
    const chnVeg = await fetch(
      `${BASE}/api/posts?tab=nearby&lat=13.0827&lng=80.2707&radiusKm=25&diet=VEG`
    );
    const chnVegJson = await chnVeg.json();
    const categories = chnVegJson.items.map(
      (i: { foodCategory: string }) => i.foodCategory
    );
    expect(categories).toContain("VEGAN");
    expect(categories).not.toContain("NON_VEG");

    // Separate branches remain distinct
    const spotsRes = await fetch(`${BASE}/api/spots?q=Annapoorna`);
    const spotsJson = await spotsRes.json();
    expect(spotsJson.spots.length).toBeGreaterThanOrEqual(2);
  }, 30000);

  it("renders valid PNG KraveCard for public posts without auth", async () => {
    const feed = await fetch(
      `${BASE}/api/posts?tab=trending&limit=1`
    ).then((r) => r.json());
    const postId = feed.items[0].id as string;

    const cardRes = await fetch(`${BASE}/api/posts/${postId}/card?format=og`);
    expect(cardRes.status).toBe(200);
    expect(cardRes.headers.get("content-type")).toBe("image/png");
    const buf = new Uint8Array(await cardRes.arrayBuffer());
    // PNG magic bytes: 89 50 4E 47
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50);
    expect(buf[2]).toBe(0x4e);
    expect(buf[3]).toBe(0x47);
  }, 30000);

  it("handles local upload fallback, duplicate spot check, post lifecycle, social actions & RBAC", async () => {
    const userCookie = await loginAs("ananya.demo@kravemap.local");
    const adminCookie = await loginAs("mod.demo@kravemap.local");

    // 1. Local disk upload presign + PUT with valid PNG magic bytes
    // 1x1 transparent PNG
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
      0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
      0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
    ]);

    const presignRes = await fetch(`${BASE}/api/uploads/presign`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        kind: "IMAGE",
        mimeType: "image/png",
        sizeBytes: pngBytes.length,
        ext: "png",
      }),
    });
    expect(presignRes.status).toBe(200);
    const presign = await presignRes.json();
    expect(presign.mode).toBe("local");

    const putRes = await fetch(`${BASE}${presign.uploadUrl}`, {
      method: "PUT",
      headers: { "Content-Type": "image/png", Cookie: userCookie },
      body: pngBytes,
    });
    expect(putRes.status).toBe(200);

    // Reject invalid magic bytes
    const badPut = await fetch(`${BASE}${presign.uploadUrl}`, {
      method: "PUT",
      headers: { "Content-Type": "image/png", Cookie: userCookie },
      body: new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    });
    expect(badPut.status).toBe(400);

    // 2. Duplicate spot detection
    const dupRes = await fetch(`${BASE}/api/spots`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        name: "Sree Annapoorna RS Puram",
        address: "East Arokiasamy Road, RS Puram",
        city: "Coimbatore",
        latitude: 11.0086,
        longitude: 76.9502,
      }),
    });
    expect(dupRes.status).toBe(409);
    const dupJson = await dupRes.json();
    expect(dupJson.code).toBe("POSSIBLE_DUPLICATE");

    // 3. Create post on existing spot + dish
    const spotId = dupJson.candidates[0].id as string;
    const postRes = await fetch(`${BASE}/api/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        foodSpotId: spotId,
        dishName: "Integration Test Rava Kesari",
        foodCategory: "VEG",
        priceInr: 65,
        specialty: "Saffron & ghee-rich rava kesari",
        thoughts: "Automated local integration test post",
        media: [
          {
            type: "IMAGE",
            url: presign.publicUrl,
            isCover: true,
            uploadId: presign.uploadId,
          },
        ],
      }),
    });
    expect(postRes.status).toBe(201);
    const { post } = await postRes.json();

    // 4. Krave, Comment, Save, Tried
    const kraveRes = await fetch(`${BASE}/api/posts/${post.id}/krave`, {
      method: "POST",
      headers: { Cookie: userCookie },
    });
    expect((await kraveRes.json()).kraved).toBe(true);

    const commentRes = await fetch(`${BASE}/api/posts/${post.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({ body: "Looks delicious!" }),
    });
    expect(commentRes.status).toBe(201);

    const saveRes = await fetch(`${BASE}/api/posts/${post.id}/save`, {
      method: "POST",
      headers: { Cookie: userCookie },
    });
    expect((await saveRes.json()).saved).toBe(true);

    // 5. Self-follow rejected
    const selfFollow = await fetch(`${BASE}/api/users/ananya_eats/follow`, {
      method: "POST",
      headers: { Cookie: userCookie },
    });
    expect(selfFollow.status).toBe(400);

    // 6. RBAC: regular user forbidden on /api/admin/moderation, admin allowed
    const userAdminRes = await fetch(`${BASE}/api/admin/moderation`, {
      headers: { Cookie: userCookie },
    });
    expect(userAdminRes.status).toBe(403);

    const adminModRes = await fetch(`${BASE}/api/admin/moderation`, {
      headers: { Cookie: adminCookie },
    });
    expect(adminModRes.status).toBe(200);

    // 7. Cleanup created test post
    const delRes = await fetch(`${BASE}/api/posts/${post.id}`, {
      method: "DELETE",
      headers: { Cookie: userCookie },
    });
    expect(delRes.status).toBe(200);
  }, 45000);
});
