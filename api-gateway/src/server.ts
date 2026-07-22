import dotenv from "dotenv";
dotenv.config();

import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import Redis from "ioredis";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import proxy from "express-http-proxy";
import logger from "./utils/logger";
import errorHandler from "./middleware/errorhandler";
import { validateToken } from "./middleware/authMiddleware";

const app = express();
const PORT = process.env.PORT || 3000;
const IDENTITY_SERVICE_URL = process.env.IDENTITY_SERVICE_URL || "http://localhost:3001";
const POST_SERVICE_URL = process.env.POST_SERVICE_URL || "http://localhost:3002";
const MEDIA_SERVICE_URL = process.env.MEDIA_SERVICE_URL || "http://localhost:3003";
const SEARCH_SERVICE_URL = process.env.SEARCH_SERVICE_URL || "http://localhost:3004";
const redisClient = new Redis(process.env.REDIS_URL as string);

app.use(helmet());
app.use(cors());
app.use(express.json());

const ratelimitOptions = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({ success: false, message: "Too many requests" });
  },
  store: new RedisStore({
    sendCommand: ((command: string, ...args: string[]) => redisClient.call(command, ...args)) as any,
  }),
});

app.use(ratelimitOptions);

app.use((req: Request, res: Response, next: NextFunction) => {
  logger.info(`Received ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${JSON.stringify(req.body)}`);
  next();
});

const proxyOptions = {
  proxyReqPathResolver: (req: Request) => req.originalUrl.replace(/^\/v1/, "/api"),
  proxyErrorHandler: (err: Error, res: Response, next: NextFunction) => {
    logger.error(`Proxy error: ${err.message}`);
    res.status(500).json({
      message: "Internal server error",
      error: err.message,
    });
  },
};

app.use(
  "/v1/auth",
  proxy(IDENTITY_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts: any, srcReq: Request) => {
      proxyReqOpts.headers["Content-Type"] = "application/json";
      return proxyReqOpts;
    },
    userResDecorator: (proxyRes: any, proxyResData: any) => {
      logger.info(`Response received from Identity service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
  })
);

app.use(
  "/v1/posts",
  validateToken,
  proxy(POST_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts: any, srcReq: Request) => {
      proxyReqOpts.headers["Content-Type"] = "application/json";
      proxyReqOpts.headers["x-user-id"] = srcReq.user?.userId;
      return proxyReqOpts;
    },
    userResDecorator: (proxyRes: any, proxyResData: any) => {
      logger.info(`Response received from Post service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
  })
);

app.use(
  "/v1/media",
  validateToken,
  proxy(MEDIA_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts: any, srcReq: Request) => {
      proxyReqOpts.headers["x-user-id"] = srcReq.user?.userId;
      if (!srcReq.headers["content-type"]?.toString().startsWith("multipart/form-data")) {
        proxyReqOpts.headers["Content-Type"] = "application/json";
      }
      return proxyReqOpts;
    },
    userResDecorator: (proxyRes: any, proxyResData: any) => {
      logger.info(`Response received from media service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
    parseReqBody: false,
  })
);

app.use(
  "/v1/search",
  validateToken,
  proxy(SEARCH_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts: any, srcReq: Request) => {
      proxyReqOpts.headers["Content-Type"] = "application/json";
      proxyReqOpts.headers["x-user-id"] = srcReq.user?.userId;
      return proxyReqOpts;
    },
    userResDecorator: (proxyRes: any, proxyResData: any) => {
      logger.info(`Response received from Search service: ${proxyRes.statusCode}`);
      return proxyResData;
    },
  })
);

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`API Gateway is running on port ${PORT}`);
  logger.info(`Identity service is running on port ${IDENTITY_SERVICE_URL}`);
  logger.info(`Post service is running on port ${POST_SERVICE_URL}`);
  logger.info(`Media service is running on port ${MEDIA_SERVICE_URL}`);
  logger.info(`Search service is running on port ${SEARCH_SERVICE_URL}`);
  logger.info(`Redis Url ${process.env.REDIS_URL}`);
});
