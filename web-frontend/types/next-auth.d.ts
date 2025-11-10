import NextAuth, { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    accessToken?: string
    user: {
      id: string
      email: string
      name?: string
      firstName?: string
      lastName?: string
      role?: string
      roles?: any[]
      permissions?: string[]
      organization?: any
    } & DefaultSession["user"]
  }

  interface User {
    id: string
    email: string
    name?: string
    firstName?: string
    lastName?: string
    role?: string
    roles?: any[]
    permissions?: string[]
    organization?: any
    token: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string
    user?: {
      id: string
      email: string
      name?: string
      firstName?: string
      lastName?: string
      role?: string
      roles?: any[]
      permissions?: string[]
      organization?: any
    }
  }
}