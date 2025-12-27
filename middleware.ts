import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/auth/signin",
  },
  callbacks: {
    authorized: ({ token, req }) => {
      // Allow access if token exists or if it's a public route
      if (token) return true;
      const pathname = req.nextUrl.pathname;
      // Allow onboarding without auth (will be handled by page itself)
      if (pathname.startsWith("/onboarding")) return true;
      return false;
    },
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/planner/:path*",
    "/timer/:path*",
    "/progress/:path*",
  ],
};

