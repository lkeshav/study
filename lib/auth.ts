import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import { prisma } from "@/lib/prisma";

// Demo mode: In-memory user store (when no database)
const demoUsers = new Map<string, { id: string; email: string; name: string }>();

// Check if database is available
const hasDatabase = !!process.env.DATABASE_URL && process.env.DATABASE_URL !== "";

export const authOptions: NextAuthOptions = {
  ...(hasDatabase ? { adapter: PrismaAdapter(prisma) } : {}),
  secret: process.env.NEXTAUTH_SECRET || "demo-secret-key-change-in-production",
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // Demo mode: No database connection
        if (!hasDatabase) {
          // Create or get demo user
          let user = demoUsers.get(credentials.email);
          if (!user) {
            user = {
              id: `demo-${Date.now()}`,
              email: credentials.email,
              name: credentials.email.split("@")[0],
            };
            demoUsers.set(credentials.email, user);
          }
          return user;
        }

        // Database mode
        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
          });

          if (!user) {
            // For demo purposes, create user if doesn't exist
            const newUser = await prisma.user.create({
              data: {
                email: credentials.email,
                name: credentials.email.split("@")[0],
              },
            });
            return {
              id: newUser.id,
              email: newUser.email,
              name: newUser.name,
            };
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
          };
        } catch (error) {
          // If database fails, fall back to demo mode
          console.warn("Database connection failed, using demo mode:", error);
          let user = demoUsers.get(credentials.email);
          if (!user) {
            user = {
              id: `demo-${Date.now()}`,
              email: credentials.email,
              name: credentials.email.split("@")[0],
            };
            demoUsers.set(credentials.email, user);
          }
          return user;
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID || "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
};

