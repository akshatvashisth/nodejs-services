import Media from "../models/Media";
import { uploadMediaToCloudinary } from "../utils/cloudinary";
import logger from "../utils/logger";
import { Request, Response } from "express";

export const uploadMedia = async (req: Request, res: Response) => {
  logger.info("Starting media upload");
  try {
    if (!req.file) {
      logger.error("No file found. Please add a file and try again!");
      return res.status(400).json({
        success: false,
        message: "No file found. Please add a file and try again!",
      });
    }

    const { originalname, mimetype } = req.file;
    const userId = req.user?.userId;

    logger.info(`File details: name=${originalname}, type=${mimetype}`);
    logger.info("Uploading to cloudinary starting...");

    const cloudinaryUploadResult = await uploadMediaToCloudinary(req.file);
    logger.info(`Cloudinary upload successfully. Public Id: - ${cloudinaryUploadResult.public_id}`);

    const newlyCreatedMedia = new Media({
      publicId: cloudinaryUploadResult.public_id,
      originalName: originalname,
      mimeType: mimetype,
      url: cloudinaryUploadResult.secure_url,
      userId,
    });

    await newlyCreatedMedia.save();

    res.status(201).json({
      success: true,
      mediaId: newlyCreatedMedia._id,
      url: newlyCreatedMedia.url,
      message: "Media upload is successfully",
    });
  } catch (error) {
    logger.error("Error creating media", error);
    res.status(500).json({
      success: false,
      message: "Error creating media",
    });
  }
};

export const getAllMedias = async (req: Request, res: Response) => {
  try {
    const result = await Media.find({ userId: req.user?.userId });

    if (result.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Cann't find any media for this user",
      });
    }

    return res.json(result);
  } catch (error) {
    logger.error("Error fetching medias", error);
    res.status(500).json({
      success: false,
      message: "Error fetching medias",
    });
  }
};
