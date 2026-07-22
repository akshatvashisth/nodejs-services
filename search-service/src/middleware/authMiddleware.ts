import logger from "../utils/logger";
import { NextFunction, Request, Response } from "express";

declare module "express-serve-static-core" {
  interface Request {
    user?: {
      userId?: string;
      [key: string]: any;
    };
  }
}

export const authenticateRequest = (req: Request, res: Response, next: NextFunction) => {
  const userId = Array.isArray(req.headers["x-user-id"]) ? req.headers["x-user-id"][0] : req.headers["x-user-id"];

  if (!userId) {
    logger.warn("Access attempted without user ID");
    return res.status(401).json({
      success: false,
      message: "Authencation required! Please login to continue",
    });
  }

  req.user = { userId };
  next();
};
