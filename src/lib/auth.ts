import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
      }
      if (trigger === "update" && session) {
        if (typeof session.username === "string") {
          token.username = session.username;
        }
        if (typeof session.name === "string") {
          token.name = session.name;
        }
      }
      if (token.id) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id as string },
            select: {
              role: true,
              suspendedAt: true,
              deletedAt: true,
              profile: {
                select: {
                  username: true,
                  displayName: true,
                  avatarUrl: true,
                  onboardingCompletedAt: true,
                },
              },
            },
          });
          if (dbUser && !dbUser.deletedAt && !dbUser.suspendedAt) {
            token.role = dbUser.role;
            token.username = dbUser.profile?.username ?? null;
            token.name = dbUser.profile?.displayName ?? token.name;
            token.picture = dbUser.profile?.avatarUrl ?? token.picture;
            token.onboardingCompleted = Boolean(dbUser.profile?.onboardingCompletedAt);
          } else {
            token.id = "";
            token.username = null;
            token.onboardingCompleted = false;
          }
        } catch {
          // Allow graceful fallback if DB is temporarily unreachable
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        session.user.role = (token.role as string) || "USER";
        session.user.username = (token.username as string | null) ?? null;
        session.user.image = (token.picture as string | null) ?? session.user.image;
        session.user.onboardingCompleted = Boolean(token.onboardingCompleted);
      } else if (session.user) {
        session.user.id = "";
        session.user.username = null;
      }
      return session;
    },
  },
});
