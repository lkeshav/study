"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Mail, Lock } from "lucide-react";
import { motion } from "framer-motion";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      
      if (result?.ok) {
        // Store user in localStorage for demo mode
        if (typeof window !== "undefined") {
          const { demoStore } = await import("@/lib/demo-store");
          demoStore.setUser({
            id: `demo-${Date.now()}`,
            email: email,
            name: email.split("@")[0],
          });
        }
        router.push("/onboarding");
        return;
      }
      
      // If sign in failed, show error but still allow demo mode
      setError(result?.error || "Sign in failed. Using demo mode...");
      
      // Fallback: proceed with demo mode anyway
      setTimeout(() => {
        if (typeof window !== "undefined") {
          const { demoStore } = require("@/lib/demo-store");
          demoStore.setUser({
            id: `demo-${Date.now()}`,
            email: email,
            name: email.split("@")[0],
          });
        }
        router.push("/onboarding");
      }, 1000);
      
    } catch (error: any) {
      console.error("Sign in error:", error);
      setError("Error occurred. Proceeding in demo mode...");
      
      // Proceed with demo mode
      if (typeof window !== "undefined") {
        const { demoStore } = require("@/lib/demo-store");
        demoStore.setUser({
          id: `demo-${Date.now()}`,
          email: email,
          name: email.split("@")[0],
        });
      }
      setTimeout(() => router.push("/onboarding"), 500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-green-50 to-purple-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className="border-0 shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <BookOpen className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-3xl font-bold">Welcome Back!</CardTitle>
            <CardDescription className="text-base">
              Sign in to continue your study journey
            </CardDescription>
            {!process.env.NEXT_PUBLIC_HAS_DATABASE && (
              <div className="mt-2 p-2 bg-blue-50 text-blue-700 text-xs rounded-lg">
                💡 Demo Mode: Use any email and password to sign in
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleEmailSignIn} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              {error && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                  {error}
                </div>
              )}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                onClick={() => signIn("google", { callbackUrl: "/onboarding" })}
                className="w-full"
              >
                Google
              </Button>
              <Button
                variant="outline"
                onClick={() => signIn("github", { callbackUrl: "/onboarding" })}
                className="w-full"
              >
                GitHub
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

