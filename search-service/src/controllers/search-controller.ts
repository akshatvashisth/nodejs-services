import Search from "../models/Search";
import logger from "../utils/logger";
import { Request, Response } from "express";

export const searchPostController = async (req: Request, res: Response) => {
  logger.info("Search endpoint hit!");
  try {
    const { query } = req.query;

    const results = await Search.find(
      {
        $text: { $search: query as string },
      },
      {
        score: { $meta: "textScore" },
      }
    )
      .sort({ score: { $meta: "textScore" } })
      .limit(10);

    res.json(results);
  } catch (e) {
    logger.error("Error while searching post", e);
    res.status(500).json({
      success: false,
      message: "Error while searching post",
    });
  }
};
