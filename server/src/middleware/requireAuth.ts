import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export interface AuthJwtPayload {
  sub: string;
  role: "admin";
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        _id: string;
        name: string;
        email: string;
        role: "admin";
      };
    }
  }
}

export const AUTH_COOKIE_NAME = "doctrack_token";

export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const bearerHeader = req.headers.authorization;
    const bearerToken =
      bearerHeader && bearerHeader.startsWith("Bearer ")
        ? bearerHeader.slice(7).trim()
        : undefined;

    const token =
      (req.cookies?.[AUTH_COOKIE_NAME] as string | undefined) || bearerToken;

    if (!token) {
      throw new AppError("Authentication required", 401, "UNAUTHORIZED");
    }

    let decoded: AuthJwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as AuthJwtPayload;
    } catch {
      throw new AppError(
        "Session expired or invalid token",
        401,
        "INVALID_TOKEN"
      );
    }

    const user = await User.findById(decoded.sub)
      .select("_id name email role")
      .lean();

    if (!user) {
      throw new AppError("Authenticated user no longer exists", 401, "UNAUTHORIZED");
    }

    if (user.role !== "admin") {
      throw new AppError("Insufficient permissions", 403, "FORBIDDEN");
    }

    req.user = {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  }
);
