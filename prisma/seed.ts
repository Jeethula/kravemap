import { PrismaClient, FoodCategory, PlaceCategory, UserRole } from "@prisma/client";
import { normalizeName, slugify } from "../src/lib/utils";

const prisma = new PrismaClient();

const DEMO_FOOD_IMAGES = {
  dosa: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=1080&q=80",
  parotta: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=1080&q=80",
  coffee: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1080&q=80",
  biryani: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=1080&q=80",
  dessert: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1080&q=80",
  chaat: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1080&q=80",
  idli: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=1080&q=80",
};

async function main() {
  console.log("Seeding KraveMap demo data (Coimbatore, Chennai, Madurai)...");

  // 1. Recommendation Tags
  const tagDefs = [
    { slug: "hidden-gem", label: "Hidden Gem", description: "Hard-to-find local treasure worth seeking out" },
    { slug: "yummy", label: "Yummy", description: "Delicious comfort dish you'd happily eat again" },
    { slug: "i-insist", label: "I Insist", description: "Non-negotiable must-order if you visit this spot" },
    { slug: "hyped", label: "Hyped", description: "Popular crowd favorite with buzz around it" },
  ];

  const tags: Record<string, string> = {};
  for (const t of tagDefs) {
    const tag = await prisma.recommendationTag.upsert({
      where: { slug: t.slug },
      update: { label: t.label, description: t.description },
      create: t,
    });
    tags[t.slug] = tag.id;
  }

  // 2. Demo Users (clearly marked as demo explorers)
  const usersData = [
    {
      email: "ananya.demo@kravemap.local",
      name: "Ananya Krishnan",
      username: "ananya_eats",
      bio: "Demo explorer • Filter coffee & Mylapore breakfast trails.",
      city: "Chennai",
      lat: 13.0338,
      lng: 80.2689,
      prefCat: FoodCategory.VEG,
      role: UserRole.USER,
    },
    {
      email: "karthik.demo@kravemap.local",
      name: "Karthik Subramanian",
      username: "karthik_kovai",
      bio: "Demo explorer • Chasing bun parotta & late-night carts in Coimbatore.",
      city: "Coimbatore",
      lat: 11.0168,
      lng: 76.9558,
      prefCat: FoodCategory.NON_VEG,
      role: UserRole.USER,
    },
    {
      email: "meena.demo@kravemap.local",
      name: "Meenakshi Sundaram",
      username: "madurai_foodie",
      bio: "Demo explorer • Madurai street food, kari dosa & jigarthanda.",
      city: "Madurai",
      lat: 9.9252,
      lng: 78.1198,
      prefCat: FoodCategory.UNKNOWN,
      role: UserRole.USER,
    },
    {
      email: "mod.demo@kravemap.local",
      name: "KraveMap Steward",
      username: "kravemap_mod",
      bio: "Community moderation & duplicate spot steward.",
      city: "Coimbatore",
      lat: 11.0168,
      lng: 76.9558,
      prefCat: FoodCategory.VEG,
      role: UserRole.ADMIN,
    },
  ];

  const users: Record<string, string> = {};
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: {
        email: u.email,
        name: u.name,
        role: u.role,
        profile: {
          create: {
            username: u.username,
            displayName: u.name,
            bio: u.bio,
            preferredFoodCategory: u.prefCat,
            preferredLocationName: `${u.city}, Tamil Nadu`,
            preferredCity: u.city,
            preferredLat: u.lat,
            preferredLng: u.lng,
            preferredRadiusKm: 25,
            onboardingCompletedAt: new Date(),
          },
        },
      },
    });
    users[u.username] = user.id;
  }

  // 3. Canonical FoodSpots (including separate branches of the same restaurant)
  const spotsData = [
    {
      name: "Sree Annapoorna (RS Puram)",
      placeCategory: PlaceCategory.RESTAURANT,
      latitude: 11.0085,
      longitude: 76.9501,
      address: "75 East Arokiasamy Road, RS Puram, Coimbatore",
      locality: "RS Puram",
      city: "Coimbatore",
      state: "Tamil Nadu",
      creator: "karthik_kovai",
    },
    {
      name: "Sree Annapoorna (Gandhipuram)",
      placeCategory: PlaceCategory.RESTAURANT,
      latitude: 11.0183,
      longitude: 76.9682,
      address: "Cross Cut Road, Gandhipuram, Coimbatore",
      locality: "Gandhipuram",
      city: "Coimbatore",
      state: "Tamil Nadu",
      creator: "karthik_kovai",
    },
    {
      name: "Race Course Night Parotta Cart",
      placeCategory: PlaceCategory.FOOD_CART,
      latitude: 11.0018,
      longitude: 76.9765,
      address: "Near Thomas Park Junction, Race Course, Coimbatore",
      locality: "Race Course",
      city: "Coimbatore",
      state: "Tamil Nadu",
      creator: "karthik_kovai",
    },
    {
      name: "Mylapore Tank Corner Filter Coffee",
      placeCategory: PlaceCategory.TEA_SHOP,
      latitude: 13.0336,
      longitude: 80.2697,
      address: "South Mada Street, Kapaleeshwarar Tank Corner, Mylapore, Chennai",
      locality: "Mylapore",
      city: "Chennai",
      state: "Tamil Nadu",
      creator: "ananya_eats",
    },
    {
      name: "Murugan Idli Shop (T. Nagar)",
      placeCategory: PlaceCategory.RESTAURANT,
      latitude: 13.0418,
      longitude: 80.2341,
      address: "GN Chetty Road, T. Nagar, Chennai",
      locality: "T. Nagar",
      city: "Chennai",
      state: "Tamil Nadu",
      creator: "ananya_eats",
    },
    {
      name: "Murugan Idli Shop (Besant Nagar)",
      placeCategory: PlaceCategory.RESTAURANT,
      latitude: 13.0002,
      longitude: 80.2715,
      address: "6th Avenue, Elliot's Beach Road, Besant Nagar, Chennai",
      locality: "Besant Nagar",
      city: "Chennai",
      state: "Tamil Nadu",
      creator: "ananya_eats",
    },
    {
      name: "Burma Bazaar Atho Cart",
      placeCategory: PlaceCategory.STREET_FOOD_STALL,
      latitude: 13.0897,
      longitude: 80.2901,
      address: "2nd Line Beach Road, Parry's Corner, Chennai",
      locality: "Parry's Corner",
      city: "Chennai",
      state: "Tamil Nadu",
      creator: "ananya_eats",
    },
    {
      name: "Simmakkal Konar Kadai",
      placeCategory: PlaceCategory.MESS,
      latitude: 9.9278,
      longitude: 78.1204,
      address: "Simmakkal Main Road, Madurai",
      locality: "Simmakkal",
      city: "Madurai",
      state: "Tamil Nadu",
      creator: "madurai_foodie",
    },
    {
      name: "Madurai Famous Jigarthanda Stall",
      placeCategory: PlaceCategory.STREET_FOOD_STALL,
      latitude: 9.9195,
      longitude: 78.1243,
      address: "East Masi Street Corner, Madurai",
      locality: "East Masi Street",
      city: "Madurai",
      state: "Tamil Nadu",
      creator: "madurai_foodie",
    },
    {
      name: "Anna Nagar Bun Parotta Kadai",
      placeCategory: PlaceCategory.STREET_FOOD_STALL,
      latitude: 9.9212,
      longitude: 78.1465,
      address: "80 Feet Road, Anna Nagar, Madurai",
      locality: "Anna Nagar",
      city: "Madurai",
      state: "Tamil Nadu",
      creator: "madurai_foodie",
    },
  ];

  const spots: Record<string, string> = {};
  for (const s of spotsData) {
    const slug = slugify(s.name);
    const spot = await prisma.foodSpot.upsert({
      where: { slug },
      update: {},
      create: {
        name: s.name,
        normalizedName: normalizeName(s.name),
        slug,
        placeCategory: s.placeCategory,
        latitude: s.latitude,
        longitude: s.longitude,
        address: s.address,
        locality: s.locality,
        city: s.city,
        state: s.state,
        country: "India",
        createdById: users[s.creator],
        isDemo: true,
      },
    });
    spots[slug] = spot.id;
  }

  // 4. Dishes & Demo Posts
  const postsInput = [
    {
      spotSlug: "sree-annapoorna-rs-puram",
      dishName: "Ghee Roast Dosa & Filter Coffee",
      foodCategory: FoodCategory.VEG,
      priceInr: 145,
      specialty: "Paper-crisp cone dosa drenched in cow ghee with 4 chutneys",
      thoughts:
        "[Demo] Morning staple in RS Puram — ask for the coconut chutney extra spicy and finish with a brass davara coffee.",
      image: DEMO_FOOD_IMAGES.dosa,
      author: "karthik_kovai",
      tags: ["i-insist", "yummy"],
      isHiddenGem: false,
      daysAgo: 1,
    },
    {
      spotSlug: "sree-annapoorna-gandhipuram",
      dishName: "Sambar Vada",
      foodCategory: FoodCategory.VEG,
      priceInr: 70,
      specialty: "Crisp medu vada soaked in aromatic Coimbatore-style sambar",
      thoughts:
        "[Demo] Gandhipuram branch hits different right at 4 PM when a fresh batch of vadas comes out.",
      image: DEMO_FOOD_IMAGES.idli,
      author: "ananya_eats",
      tags: ["yummy"],
      isHiddenGem: false,
      daysAgo: 2,
    },
    {
      spotSlug: "race-course-night-parotta-cart",
      dishName: "Egg Kothu Parotta",
      foodCategory: FoodCategory.EGG,
      priceInr: 110,
      specialty: "Minced flaky parotta tossed on a roaring iron tawa with salna",
      thoughts:
        "[Demo] Unlisted night cart near Thomas Park — the rhythmic clang of the spatulas tells you it's open.",
      image: DEMO_FOOD_IMAGES.parotta,
      author: "karthik_kovai",
      tags: ["hidden-gem", "i-insist"],
      isHiddenGem: true,
      daysAgo: 0,
    },
    {
      spotSlug: "mylapore-tank-corner-filter-coffee",
      dishName: "Brass Davara Filter Coffee",
      foodCategory: FoodCategory.VEG,
      priceInr: 35,
      specialty: "80:20 Peaberry & chicory decoction frothed high",
      thoughts:
        "[Demo] Best 6:30 AM stop around Kapaleeshwarar tank before the morning rush.",
      image: DEMO_FOOD_IMAGES.coffee,
      author: "ananya_eats",
      tags: ["i-insist", "hidden-gem"],
      isHiddenGem: true,
      daysAgo: 1,
    },
    {
      spotSlug: "murugan-idli-shop-t-nagar",
      dishName: "Ghee Podi Idli",
      foodCategory: FoodCategory.VEG,
      priceInr: 120,
      specialty: "Pillow-soft steamed idlis coated in roasted sesame milagai podi",
      thoughts:
        "[Demo] T. Nagar branch consistently nails the softest idli texture with four chutneys.",
      image: DEMO_FOOD_IMAGES.idli,
      author: "ananya_eats",
      tags: ["hyped", "yummy"],
      isHiddenGem: false,
      daysAgo: 3,
    },
    {
      spotSlug: "burma-bazaar-atho-cart",
      dishName: "Veg Atho",
      foodCategory: FoodCategory.VEGAN,
      priceInr: 80,
      specialty: "Burmese-style hand-tossed noodles with garlic oil, fried onions & tamarind broth",
      thoughts:
        "[Demo] Naturally vegan street classic in Parry's — ask for extra crispy garlic flakes and banana stem soup.",
      image: DEMO_FOOD_IMAGES.chaat,
      author: "ananya_eats",
      tags: ["hidden-gem", "i-insist"],
      isHiddenGem: true,
      daysAgo: 2,
    },
    {
      spotSlug: "simmakkal-konar-kadai",
      dishName: "Mutton Kari Dosa",
      foodCategory: FoodCategory.NON_VEG,
      priceInr: 220,
      specialty: "Three-layer uthappam topped with egg & spiced minced mutton keema",
      thoughts:
        "[Demo] Iconic Madurai thick dosa — crisp edges, juicy keema center. Share one if you're doing a trail.",
      image: DEMO_FOOD_IMAGES.dosa,
      author: "madurai_foodie",
      tags: ["i-insist", "hyped"],
      isHiddenGem: false,
      daysAgo: 1,
    },
    {
      spotSlug: "madurai-famous-jigarthanda-stall",
      dishName: "Special Basundi Jigarthanda",
      foodCategory: FoodCategory.VEG,
      priceInr: 90,
      specialty: "Chilled almond gum, nannari syrup, thick reduced milk & house ice cream",
      thoughts:
        "[Demo] Essential cooldown after spicy Madurai street food. The reduced milk layer makes all the difference.",
      image: DEMO_FOOD_IMAGES.dessert,
      author: "madurai_foodie",
      tags: ["i-insist", "yummy"],
      isHiddenGem: false,
      daysAgo: 0,
    },
    {
      spotSlug: "anna-nagar-bun-parotta-kadai",
      dishName: "Madurai Bun Parotta",
      foodCategory: FoodCategory.VEG,
      priceInr: 60,
      specialty: "Fluffy, coiled, crispy-crusted parotta served with peppery veg kurma",
      thoughts:
        "[Demo] Hidden neighborhood stall with flaky layers that pull apart like a warm brioche.",
      image: DEMO_FOOD_IMAGES.parotta,
      author: "madurai_foodie",
      tags: ["hidden-gem", "yummy"],
      isHiddenGem: true,
      daysAgo: 2,
    },
    // Extra demo posts: multiple contributors on same dish + Murugan Idli Besant Nagar branch + extra Chennai/Coimbatore/Madurai dishes
    {
      spotSlug: "sree-annapoorna-rs-puram",
      dishName: "Ghee Roast Dosa & Filter Coffee",
      foodCategory: FoodCategory.VEG,
      priceInr: 155,
      specialty: "Crisp golden ghee roast with piping hot brass davara coffee",
      thoughts:
        "[Demo] Second visit this week — still unbeatable crispness and fresh sambar.",
      image: DEMO_FOOD_IMAGES.dosa,
      author: "ananya_eats",
      tags: ["yummy"],
      isHiddenGem: false,
      daysAgo: 0,
    },
    {
      spotSlug: "murugan-idli-shop-besant-nagar",
      dishName: "Podi Onion Uthappam",
      foodCategory: FoodCategory.VEG,
      priceInr: 135,
      specialty: "Thick golden uthappam studded with caramelized shallots & sesame podi",
      thoughts:
        "[Demo] Besant Nagar branch right off Elliot's Beach — great post-walk dinner.",
      image: DEMO_FOOD_IMAGES.dosa,
      author: "ananya_eats",
      tags: ["yummy", "i-insist"],
      isHiddenGem: false,
      daysAgo: 1,
    },
    {
      spotSlug: "race-course-night-parotta-cart",
      dishName: "Chilli Parotta",
      foodCategory: FoodCategory.VEG,
      priceInr: 95,
      specialty: "Torn flaky parotta tossed with bell peppers, curry leaves & garlic",
      thoughts:
        "[Demo] Vegetarian street-cart favorite at Race Course after 8 PM.",
      image: DEMO_FOOD_IMAGES.parotta,
      author: "madurai_foodie",
      tags: ["hidden-gem"],
      isHiddenGem: true,
      daysAgo: 1,
    },
    {
      spotSlug: "simmakkal-konar-kadai",
      dishName: "Mutton Kari Dosa",
      foodCategory: FoodCategory.NON_VEG,
      priceInr: 230,
      specialty: "Signature 3-layer kari dosa with spiced keema and egg",
      thoughts:
        "[Demo] Worth the detour in Madurai — go around 7 PM before the rush.",
      image: DEMO_FOOD_IMAGES.dosa,
      author: "karthik_kovai",
      tags: ["i-insist"],
      isHiddenGem: false,
      daysAgo: 0,
    },
  ];

  const createdDishes: Record<string, string> = {};
  for (const p of postsInput) {
    const foodSpotId = spots[p.spotSlug]!;
    const normDish = normalizeName(p.dishName);
    const dish = await prisma.dish.upsert({
      where: {
        foodSpotId_normalizedName: {
          foodSpotId,
          normalizedName: normDish,
        },
      },
      update: {},
      create: {
        foodSpotId,
        name: p.dishName,
        normalizedName: normDish,
        foodCategory: p.foodCategory,
        description: p.specialty,
        latestPriceInr: p.priceInr,
        minPriceInr: p.priceInr,
        maxPriceInr: p.priceInr,
        kraveCount: 12,
        postCount: 1,
        contributorCount: 1,
        isDemo: true,
      },
    });
    createdDishes[`${p.spotSlug}:${normDish}`] = dish.id;

    const existingPost = await prisma.post.findFirst({
      where: {
        authorId: users[p.author]!,
        dishId: dish.id,
        isDemo: true,
      },
    });

    if (!existingPost) {
      const createdAt = new Date(Date.now() - p.daysAgo * 24 * 60 * 60 * 1000);
      const post = await prisma.post.create({
        data: {
          authorId: users[p.author]!,
          foodSpotId,
          dishId: dish.id,
          foodCategory: p.foodCategory,
          specialty: p.specialty,
          thoughts: p.thoughts,
          priceInr: p.priceInr,
          kraveCount: Math.floor(Math.random() * 25) + 5,
          isHiddenGem: p.isHiddenGem,
          isDemo: true,
          createdAt,
          media: {
            create: {
              type: "IMAGE",
              url: p.image,
              sortOrder: 0,
              isCover: true,
              width: 1080,
              height: 810,
            },
          },
        },
      });

      for (const tagSlug of p.tags) {
        const tagId = tags[tagSlug];
        if (tagId) {
          await prisma.postRecommendationTag.create({
            data: {
              postId: post.id,
              tagId,
              userId: users[p.author]!,
            },
          });
        }
      }
    }
  }

  // 5. Demo Food Trails
  const maduraiTrailSlug = "madurai-evening-street-trail-demo";
  await prisma.foodTrail.upsert({
    where: { slug: maduraiTrailSlug },
    update: {},
    create: {
      authorId: users["madurai_foodie"]!,
      title: "Madurai Evening Street Trail (Demo)",
      slug: maduraiTrailSlug,
      description:
        "Start with Kari Dosa at Simmakkal, walk to East Masi for Jigarthanda, and finish with Bun Parotta.",
      city: "Madurai",
      isPublic: true,
      saveCount: 14,
      isDemo: true,
      stops: {
        create: [
          {
            foodSpotId: spots["simmakkal-konar-kadai"]!,
            dishId: createdDishes["simmakkal-konar-kadai:mutton kari dosa"],
            sortOrder: 0,
            note: "Share 1 Kari Dosa to save room!",
          },
          {
            foodSpotId: spots["madurai-famous-jigarthanda-stall"]!,
            dishId: createdDishes["madurai-famous-jigarthanda-stall:special basundi jigarthanda"],
            sortOrder: 1,
            note: "Cool down with Special Jigarthanda.",
            approxDistanceFromPrevKm: 1.1,
          },
          {
            foodSpotId: spots["anna-nagar-bun-parotta-kadai"]!,
            dishId: createdDishes["anna-nagar-bun-parotta-kadai:madurai bun parotta"],
            sortOrder: 2,
            note: "Late dinner bun parotta.",
            approxDistanceFromPrevKm: 2.6,
          },
        ],
      },
    },
  });

  // 6. Chennai Morning Food Trail (Demo)
  const chennaiTrailSlug = "chennai-mylapore-morning-trail-demo";
  await prisma.foodTrail.upsert({
    where: { slug: chennaiTrailSlug },
    update: {},
    create: {
      authorId: users["ananya_eats"]!,
      title: "Mylapore to Besant Nagar Morning Trail (Demo)",
      slug: chennaiTrailSlug,
      description:
        "Sunrise filter coffee at Mylapore tank, podi idli in T. Nagar, and beachside uthappam in Besant Nagar.",
      city: "Chennai",
      isPublic: true,
      saveCount: 9,
      isDemo: true,
      stops: {
        create: [
          {
            foodSpotId: spots["mylapore-tank-corner-filter-coffee"]!,
            dishId: createdDishes["mylapore-tank-corner-filter-coffee:brass davara filter coffee"],
            sortOrder: 0,
            note: "Start at 6:30 AM with brass davara coffee.",
          },
          {
            foodSpotId: spots["murugan-idli-shop-t-nagar"]!,
            dishId: createdDishes["murugan-idli-shop-t-nagar:ghee podi idli"],
            sortOrder: 1,
            note: "Share a plate of ghee podi idli.",
            approxDistanceFromPrevKm: 3.9,
          },
          {
            foodSpotId: spots["murugan-idli-shop-besant-nagar"]!,
            dishId: createdDishes["murugan-idli-shop-besant-nagar:podi onion uthappam"],
            sortOrder: 2,
            note: "Finish near Elliot's Beach.",
            approxDistanceFromPrevKm: 6.1,
          },
        ],
      },
    },
  });

  // 7. Demo Follow relationships
  await prisma.follow.upsert({
    where: {
      followerId_followingId: {
        followerId: users["ananya_eats"]!,
        followingId: users["karthik_kovai"]!,
      },
    },
    update: {},
    create: {
      followerId: users["ananya_eats"]!,
      followingId: users["karthik_kovai"]!,
    },
  });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
