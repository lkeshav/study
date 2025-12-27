import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

// Ensure we have a secret
if (!process.env.NEXTAUTH_SECRET) {
  process.env.NEXTAUTH_SECRET = "demo-secret-key-for-development-only";
}

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
