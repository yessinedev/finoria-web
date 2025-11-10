import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { authService } from "@/lib/api/auth.service"

const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        organizationSlug: { label: "Organization Slug", type: "text" }
      },
      async authorize(credentials) {
        try {
          const response = await authService.login({
            email: credentials.email as string,
            password: credentials.password as string,
            organizationSlug: credentials.organizationSlug as string
          })

          return {
            id: response.user.id.toString(),
            email: response.user.email,
            name: `${response.user.firstName || ''} ${response.user.lastName || ''}`.trim(),
            firstName: response.user.firstName,
            lastName: response.user.lastName,
            role: response.user.role,
            roles: response.user.roles,
            permissions: response.user.permissions,
            organization: response.organization,
            token: response.token
          }
        } catch (error) {
          console.error("Auth error:", error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.token
        token.user = {
          id: user.id,
          email: user.email,
          name: user.name,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          roles: user.roles,
          permissions: user.permissions,
          organization: user.organization
        }
      }
      return token
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string
      session.user = token.user as any
      return session
    }
  },
  pages: {
    signIn: "/auth/login"
  },
  session: {
    strategy: "jwt" as const
  },
  secret: process.env.NEXTAUTH_SECRET
})

export { handler as GET, handler as POST }