# KraveMap — Full-Stack Product Implementation

## 1. Your role

Act as a senior full-stack engineer, product architect, UI/UX designer, database architect, security engineer and QA engineer.

Build a complete, functional, production-oriented web application called **KraveMap**.

Do not build only a landing page, static prototype or UI mockup. Implement the frontend, backend, authentication, database, storage, geographic discovery, social features, moderation and deployment configuration.

Official website: https://www.kravemap.com/

Inspect the existing website and repository before implementation. Preserve the existing KraveMap branding, typography, visual identity and useful existing functionality.

## 2. Product vision

KraveMap is a community-driven, dish-first, location-based social food discovery platform.

It helps people discover what food is worth eating and where to find it.

Combine:

- Instagram's social content experience.
- Zomato's food discovery and location experience.
- KraveMap's existing brand identity and unique dish-first philosophy.

The product must have its own identity and must not directly clone another application's interface.

Core philosophy:

**Discover dishes, not just restaurants.**

Users should be able to discover exceptional dishes at restaurants, roadside stalls, bakeries, street food carts, tea shops and other food spots.

Support all Indian locations from the beginning. Architecture must support future international expansion.

## 3. Strict business rules

- Restaurants cannot register or onboard as businesses.
- No restaurant owner dashboards.
- No restaurant claiming functionality.
- No restaurant-managed menus.
- No food delivery.
- No ordering.
- No payments.
- No table reservations.
- All food recommendations originate from community users.
- Restaurants and food spots are geographic entities, not user accounts.
- Any authenticated user can tag an existing food spot or create a missing food spot.
- Automatically group posts by the canonical food spot.
- Different branches of the same restaurant must remain separate.
- Food spots can exist without a business owner's involvement.
- Public visitors can browse content without authentication.
- Authentication is required for posting and social interactions.

## 4. Technology stack

Use:

- Next.js App Router.
- TypeScript with strict mode.
- Tailwind CSS.
- shadcn/ui primitives with fully customized consumer-facing styling.
- Lucide icons.
- Prisma ORM.
- PostgreSQL.
- PostGIS where supported for geographic queries.
- Auth.js with Google OAuth.
- Cloudflare R2 for media storage.
- Cloudflare Workers and OpenNext for deployment, if compatible with the required functionality.
- MapLibre GL JS.
- Configurable map tile, place search and geocoding providers.
- Zod.
- React Hook Form.
- TanStack Query where appropriate.
- Zustand only where shared client state is necessary.
- Motion for subtle animations.
- Vitest.
- Playwright.
- pnpm.

Use current stable, mutually compatible versions.

Research official documentation before selecting versions and deployment adapters.

Prefer free-tier infrastructure. Evaluate free PostgreSQL providers such as Neon or Supabase.

Do not assume paid map APIs, video processing services or AI services are available.

If Cloudflare runtime limitations prevent a required feature, document the limitation and implement a compatible alternative. Do not silently replace the requested architecture.

## 5. Design system

Inspect the existing KraveMap website to derive the brand design tokens.

Create a reusable design system containing:

- Brand colors.
- Typography.
- Spacing.
- Border radii.
- Shadows.
- Icons.
- Buttons.
- Food category indicators.
- Media cards.
- Bottom sheets.
- Dialogs.
- Toasts.
- Skeleton loaders.
- Empty states.
- Error states.
- Responsive navigation.

Design principles:

- Mobile-first.
- Premium consumer social application.
- Food photography should dominate the interface.
- Familiar Instagram-style social interactions.
- Zomato-inspired food discovery and filters.
- Original KraveMap branding.
- Minimal visual clutter.
- Large touch targets.
- Smooth but subtle transitions.
- Accessible contrast.
- Keyboard accessibility.
- Light and dark mode.
- No generic admin dashboard appearance for consumer pages.
- Avoid excessive gradients and decorative cards.

Desktop layout should use a navigation sidebar, central feed and contextual discovery sidebar where appropriate.

Mobile layout should use bottom navigation:

Home | Explore | Create | Map | Profile

## 6. Authentication and onboarding

Implement Google OAuth only.

Public users can browse posts, search, view food spots and open shared links.

Authenticated users can:

- Create posts.
- Follow users.
- Krave posts.
- Comment and reply.
- Save dishes.
- Mark dishes as tried.
- Report content.
- Manage their profiles.

On first sign-in, collect:

- Unique username.
- Display name.
- Optional profile image.
- Optional bio.
- Preferred food category.
- Preferred exploration location.

Allow users to skip optional onboarding fields.

Request browser location only after explaining its purpose.

If location permission is denied, allow manual location selection.

Never expose a user's private home location or live location publicly.

## 7. Location system

Distinguish between:

1. Current device location.
2. Saved preferred location.
3. Active exploration location.
4. Food spot location.

A user living in Coimbatore must be able to explore Chennai without physically travelling there.

Allow users to:

- Use current location.
- Search a city or locality.
- Select a location on the map.
- Change exploration location anytime.
- Save recent locations.
- Select discovery radius.

Default discovery radius: 25 km.

Support configurable radius options of 1, 5, 10, 25 and 50 km.

Show distances relative to the active exploration location.

Use geographic indexes and efficient distance queries. Prefer PostGIS ST_DWithin and ST_Distance with geography coordinates where supported.

Provide a documented fallback using bounding-box filtering and distance calculations if PostGIS is unavailable.

## 8. Community food spot system

Create a canonical FoodSpot entity.

A FoodSpot is a community-generated geographic place, not an onboarded business.

Support:

- Restaurants.
- Street food stalls.
- Food carts.
- Bakeries.
- Cafes.
- Tea shops.
- Messes.
- Food trucks.
- Other food vendors.

When creating a post:

1. Search existing KraveMap food spots.
2. Search an external place provider if configured.
3. Display matching places.
4. Allow the user to select a place.
5. If unavailable, allow manual creation using name, address and map coordinates.
6. Check for possible duplicates before creation.
7. Create or reuse the canonical FoodSpot record.
8. Associate the post with that record.

Store:

- Name.
- Normalized name.
- Slug.
- Place category.
- Latitude.
- Longitude.
- Address.
- Locality.
- City.
- State.
- Country.
- External provider and place ID, when available.
- Creator.
- Creation timestamp.
- Moderation status.

Deduplicate using provider place IDs, normalized names, geographic proximity and address similarity.

Never automatically merge unrelated businesses solely because they are geographically close.

Provide an admin interface to review duplicate suggestions and merge food spots transactionally.

When merging, preserve posts, dishes, references and redirects.

## 9. Dish entity

A FoodSpot can contain multiple dishes.

Multiple users can post about the same dish at the same FoodSpot.

Create a canonical Dish entity containing:

- FoodSpot ID.
- Dish name.
- Normalized name.
- Food category.
- Optional description.
- Optional price.
- Created timestamp.

Allow users to select an existing dish or create a new dish while posting.

Avoid unnecessary duplicate dishes.

Support admin-assisted dish merging.

Keep individual user experiences in Post records rather than overwriting the canonical dish description with each post.

Aggregate dish popularity from genuine community interactions and distinct contributors.

## 10. Create post

Design a fast, intuitive posting flow.

Required fields:

- At least one image or video.
- Dish name.
- Food category.
- Food spot.
- Geographic location through the food spot.

Optional fields:

- Dish description.
- Personal thoughts.
- What makes the dish special.
- Price in INR.
- Visit date.
- Recommendation tags.
- Voice-note review.

Food categories:

- Vegetarian.
- Non-vegetarian.
- Egg.
- Vegan.
- Unknown, when classification is uncertain.

Clearly define filtering semantics. Vegan dishes should be included in vegetarian discovery.

Allow multiple photos and short videos.

Provide:

- Camera and gallery selection.
- Drag and drop on desktop.
- Image previews.
- Media reordering.
- Cover image selection.
- Upload progress.
- Retry failed uploads.
- Draft preservation.
- Preview before publishing.
- Edit and delete functionality.

Keep the posting experience lightweight.

## 11. Media architecture

Store media in Cloudflare R2, not PostgreSQL.

Implement secure direct uploads using short-lived presigned URLs.

Validate:

- Authentication.
- File size.
- Allowed content types.
- File signatures where feasible.
- Ownership.
- Upload completion.
- Storage object references.

Compress images on the client when practical.

Strip sensitive image metadata, particularly GPS EXIF information.

Use configurable initial limits:

- Maximum five media items per post.
- Maximum 10 MB per original image.
- Maximum 30 MB per video.
- Maximum 30 seconds per video.

Prefer browser-compatible video formats.

Generate video thumbnails.

Use lazy loading and responsive image sizing.

Do not introduce paid video transcoding as a mandatory dependency.

If reliable video transcoding is unavailable, clearly restrict supported formats and explain the limitation to users.

Clean up abandoned uploads and deleted media through scheduled maintenance.

## 12. Home feed

Implement three primary feed tabs:

- Nearby.
- Following.
- Trending.

Nearby is the default.

The feed should display:

- User avatar and username.
- Post timestamp.
- Food spot name.
- Distance.
- Photo/video carousel.
- Dish name.
- Food category.
- Optional price.
- Specialty.
- User thoughts.
- Krave button.
- Comment button.
- Share button.
- Save button.
- Get directions action.
- Report menu.

Implement infinite scrolling with cursor-based pagination.

Preserve scroll position when navigating back.

Filters:

- All.
- Veg.
- Non-veg.
- Egg.
- Vegan.
- Distance.
- Price range.
- Recent.
- Trending.
- Hidden gems.

Avoid presenting old prices or unverified dietary classifications as guaranteed current facts.

Nearby ranking should consider distance, freshness, engagement and contributor diversity.

Trending ranking should use time-decayed engagement and distinct users, with protections against spam.

Keep ranking weights configurable and document them.

## 13. Restaurant and food spot stories

Automatically generate stories from recent community posts.

Stories are grouped by FoodSpot, not by individual user.

Display a horizontal story row at the top of the feed.

Each story group should contain eligible posts from the same FoodSpot during the last seven days.

Show:

- Food spot name.
- Cover image.
- Number of recent posts.
- Viewed/unviewed indicator.

Story viewer functionality:

- Full-screen mobile experience.
- Image progress indicators.
- Video playback.
- Next and previous.
- Swipe between food spots.
- Pause and resume.
- Close.
- Dish name.
- Original contributor.
- Food category.
- Optional price.
- Krave.
- Save.
- View original post.
- Get directions.

Original posts remain permanently available unless removed.

Do not create duplicate media or separate story uploads merely to support this feature.

Respect active location and dietary filters.

## 14. Explore and search

Create a dedicated discovery page.

Support searching by:

- Dish name.
- Restaurant or food spot name.
- Username.
- City.
- Locality.
- Food category.

Implement autocomplete, debouncing, recent searches and clear search history.

Use PostgreSQL full-text search and trigram matching where supported.

Support spelling variations and partial matches.

Organize search results into:

- Dishes.
- Food spots.
- Posts.
- People.

Show trending dishes, hidden gems, nearby recommendations and food trails.

Do not depend on an LLM or vector database for basic search.

## 15. Map discovery

Build an interactive MapLibre map.

Display one marker per canonical FoodSpot.

Cluster markers at lower zoom levels.

When a user selects a marker, show a bottom sheet or popup containing:

- Food spot name.
- Distance.
- Community-recommended dishes.
- Recent food photos.
- Number of contributors.
- View food spot.
- Get directions.

Allow:

- Search this area.
- Current location.
- Change exploration location.
- Dietary filtering.
- Map/list toggle.
- Radius selection.

Map results should reflect community posts rather than indiscriminately displaying every restaurant in the external map database.

Provide navigation through external map applications.

Use production-appropriate map providers with correct attribution and usage policies.

Do not use public OpenStreetMap infrastructure as an unrestricted production backend.

## 16. Food spot detail page

Automatically generate a public page for every FoodSpot.

This is a community discovery page, not a business-managed profile.

Show:

- Food spot name.
- Address.
- Map location.
- Directions.
- Community-contributed media.
- Most Kraved dishes.
- Recent posts.
- Hidden gems.
- Distinct contributors.
- Food category filters.
- Add a recommendation.

Do not show invented opening hours, menus, contact numbers or official business claims.

If external metadata is available, respect provider licensing and attribution.

## 17. Dish detail page

Create a public page for each canonical dish.

Show:

- Dish name.
- Food spot.
- Food category.
- Community photos and videos.
- Individual recommendations.
- Number of distinct contributors.
- Krave count.
- Optional reported prices.
- Specialty descriptions.
- Save.
- Mark as tried.
- Get directions.

If the dish has multiple reported prices, show the latest reported price or a clearly labeled range.

## 18. Social functionality

Implement:

- Follow and unfollow.
- Followers and following lists.
- Krave and unkrave.
- Comments.
- Comment replies.
- Save and unsave.
- Mark as tried.
- Share.
- Notifications.
- User blocking.
- Report functionality.

Krave is the primary appreciation reaction.

Support recommendation tags inspired by the existing KraveMap website:

- Hidden Gem.
- Yummy.
- I Insist.
- Hyped.

Keep these separate from the primary Krave action.

Avoid traditional star ratings initially.

Enforce uniqueness constraints on reactions and follows.

Prevent self-following.

Use optimistic updates with rollback on failure.

## 19. User profiles

Implement public profiles containing:

- Avatar.
- Username.
- Display name.
- Bio.
- Post count.
- Followers.
- Following.
- Food recommendations.
- Explored food spots.
- Follow button.

Private profile sections:

- Saved dishes.
- Tried dishes.
- Draft posts.
- Notification settings.
- Food preferences.
- Preferred location.
- Account settings.

Allow users to edit their profiles and delete their accounts.

## 20. KraveList

Implement personal food wishlists.

Users can:

- Save dishes to try.
- Mark dishes as tried.
- Remove saved dishes.
- Create named collections.
- Filter saved dishes by city and category.
- Share public collections when explicitly enabled.

Saved collections should be private by default.

## 21. Shareable KraveCard

Automatically generate branded, downloadable share cards for published posts.

Primary format: rectangular landscape card, 1200 × 630.

Additional formats:

- Instagram portrait: 1080 × 1350.
- Story: 1080 × 1920.

Card content:

- KraveMap logo.
- Food cover image.
- Dish name.
- Veg/non-veg indicator.
- Specialty.
- Food spot name.
- Locality and city.
- Optional price.
- Contributor attribution.
- QR code linking to the original post.
- KraveMap domain.

Use the existing brand identity.

Generate actual image files, not screenshots of an inaccessible interface.

Support:

- Download PNG.
- Copy link.
- WhatsApp sharing.
- Native Web Share API where supported.
- Share image file where supported.
- Fallback to download and link sharing.

Do not claim that direct Instagram posting is supported when browser capabilities do not permit it.

Generate Open Graph metadata and preview images for public post URLs.

Public shared links must work without authentication.

## 22. Food trails

Implement community-created food trails.

A food trail is an ordered collection of recommended dishes and food spots.

Allow users to:

- Create a trail.
- Add dishes and food spots.
- Reorder stops.
- Add a description.
- Publish or keep private.
- Save another user's trail.
- Share a trail.
- View stops on a map.

Display approximate distances between stops.

Do not invent travel times when no routing provider is configured.

## 23. Hidden gems

Create a dedicated hidden-gem discovery section.

Support small vendors and places missing from external map databases.

Use community recommendations, distinct contributors and engagement to surface interesting places.

Avoid ranking solely by follower count or total likes.

Allow users to explicitly tag posts as Hidden Gem.

## 24. Voice-note reviews

Support optional short audio reviews.

Allow users to record, preview, delete and upload a voice note.

Store audio in R2.

Set configurable duration and file-size limits.

Allow users to select their spoken language.

Support multilingual text content and Unicode throughout the application.

Implement translation and transcription through optional provider interfaces.

Do not require paid AI APIs for the core application.

If no transcription provider is configured, allow original audio playback without pretending transcription or translation is available.

## 25. Notifications

Implement in-app notifications for:

- New followers.
- Kraves.
- Comments.
- Comment replies.
- Relevant moderation updates.

Group repetitive notifications where appropriate.

Provide read/unread states and mark-all-as-read.

Respect blocking and privacy rules.

Avoid mandatory paid push notification services.

## 26. Moderation and administration

Implement role-based access control.

Roles:

- USER.
- MODERATOR.
- ADMIN.

Provide a separate protected admin dashboard.

Support:

- Reported posts.
- Reported comments.
- Reported users.
- Incorrect food spot information.
- Duplicate food spots.
- Duplicate dishes.
- Spam.
- Inappropriate media.
- Misleading recommendations.

Moderators can review, dismiss, hide or remove reported content.

Admins can suspend users and merge duplicate records.

Maintain audit logs for moderation actions.

Do not implement restaurant owner roles.

Add rate limits and basic anti-spam protections.

## 27. Database architecture

Design a normalized Prisma schema.

Include entities for:

- User.
- Account.
- Session, if required by the authentication strategy.
- UserProfile or equivalent.
- FoodSpot.
- FoodSpotAlias.
- Dish.
- Post.
- PostMedia.
- MediaUpload.
- Follow.
- Krave.
- RecommendationTag.
- PostRecommendationTag.
- Comment.
- SavedDish.
- SavedCollection.
- CollectionItem.
- TriedDish.
- StoryView.
- Notification.
- FoodTrail.
- FoodTrailStop.
- SavedTrail.
- Report.
- UserBlock.
- ModerationAction.
- AuditLog.

Add appropriate foreign keys, unique constraints, indexes and deletion behavior.

Use SQL migrations for PostGIS and unsupported geographic features where necessary.

Use transactions for operations requiring consistency.

Prevent orphaned records.

Document the schema and entity relationships.

## 28. Routes

Implement public and authenticated routes including:

- /
- /home
- /explore
- /map
- /search
- /login
- /onboarding
- /create
- /post/[id]
- /spot/[slug]
- /dish/[id]
- /u/[username]
- /saved
- /trails
- /trail/[id]
- /notifications
- /settings
- /admin

Preserve the existing marketing website and waitlist where appropriate.

Provide a clear transition from the landing page into the application.

Use route groups and shared layouts.

Implement loading, error and not-found states.

## 29. Security and privacy

Implement:

- Server-side authentication.
- Server-side authorization.
- Ownership validation.
- Input validation.
- Rate limiting.
- Secure cookies.
- CSRF protections appropriate to the authentication architecture.
- XSS prevention.
- Safe database queries.
- Restricted upload permissions.
- Content Security Policy.
- Environment variable validation.
- Safe logging.
- User blocking.
- Account deletion.
- Media metadata removal.

Never expose OAuth secrets, database credentials or R2 credentials to the client.

Do not expose users' precise personal locations.

Treat all user-generated content as untrusted.

Avoid storing unnecessary personal information.

Include privacy policy, terms and community guideline drafts for owner review before public launch.

## 30. Performance and PWA

Implement:

- Responsive images.
- Lazy-loaded media.
- Cursor pagination.
- Query indexes.
- Efficient feed queries.
- Avoidance of N+1 queries.
- Route-level code splitting.
- Skeleton loaders.
- Appropriate caching.
- Accessible transitions.
- PWA manifest.
- Installable application.
- Offline fallback.
- Safe caching rules that do not expose private authenticated content.

Test mobile layouts at widths from 320px upward.

Optimize for slow mobile connections.

## 31. Free-tier infrastructure

Prefer free-tier services during development and initial launch.

Research current official pricing and limits for:

- PostgreSQL.
- Cloudflare R2.
- Cloudflare Workers.
- Map tiles.
- Geocoding.
- Place search.
- Authentication.

Document actual limits and potential cost triggers.

Do not promise unlimited free operation.

Implement configurable media quotas, upload limits and request limits.

Use provider abstractions where replacing a provider is likely.

Provide a local development mode that works without paid services.

## 32. Testing

Write unit, integration and end-to-end tests.

Cover:

- Authentication and authorization.
- Onboarding.
- Location changes.
- Nearby queries.
- Dietary filtering.
- Food spot creation.
- Duplicate place detection.
- Same restaurant with different branches.
- Multiple users posting at the same place.
- Dish grouping.
- Story grouping and expiry.
- Upload validation.
- Post creation and deletion.
- Krave and unkrave.
- Follow and unfollow.
- Comments and replies.
- Saved dishes.
- Map marker grouping.
- Share card generation.
- Public post access.
- Reports.
- Admin permissions.
- Account deletion.

Include realistic development seed data for Coimbatore, Chennai and Madurai.

Clearly identify fictional seed recommendations as demo data.

Do not publish fictional reviews as genuine user content.

## 33. Implementation phases

Phase 1: Repository audit, architecture, design system, database and authentication.

Phase 2: Onboarding, location selection, food spots, dishes, media and post creation.

Phase 3: Feed, search, filters, stories, map and public discovery pages.

Phase 4: Social interactions, profiles, notifications, KraveList and share cards.

Phase 5: Food trails, hidden gems, voice reviews, multilingual support and moderation.

Phase 6: Security, accessibility, performance, testing and deployment.

Implement all phases, not just Phase 1.

Maintain an implementation checklist and update it as features are completed.

## 34. Required deliverables

Produce:

- Complete working source code.
- Prisma schema and migrations.
- Seed scripts.
- Environment variable template.
- Local development instructions.
- Deployment configuration.
- Cloudflare R2 setup instructions.
- Google OAuth setup instructions.
- Map provider setup instructions.
- Database setup instructions.
- Architecture documentation.
- API documentation.
- Feature checklist.
- Automated tests.
- Security checklist.
- Infrastructure cost and quota documentation.
- Known limitations.
- Production launch checklist.

## 35. Execution instructions

Start by inspecting the existing repository and website.

Do not overwrite existing working functionality without understanding it.

Research official documentation for technical compatibility.

Create a detailed implementation plan and then execute it.

Make reasonable engineering decisions independently and document them.

Ask questions only when a decision genuinely blocks implementation or requires credentials, billing approval or irreversible changes.

Do not stop after generating a plan.

Do not leave core features as TODOste.

Do not implement fake backend functionality or simulated production APIs.

Use clearly separated development mocks only when necessary.

Run linting, TypeScript checks, migrations, automated tests and production builds.

Use browser-based testing to verify the actual interface.

Fix discovered errors and repeat verification.

If credentials or external services are unavailable, complete everything that can be completed locally and explicitly identify the remaining configuration steps.

Never claim a feature works unless it has been implemented and appropriately verified.

The final result should be a polished, functional, community-driven food discovery social application with the identity of KraveMap, the social familiarity of Instagram and the food discovery experience of Zomato.