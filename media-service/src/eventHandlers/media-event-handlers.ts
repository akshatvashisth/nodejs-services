import Media from "../models/Media";
import { deleteMediaFromCloudinary } from "../utils/cloudinary";
import logger from "../utils/logger";

export const handlePostDeleted = async (event: any) => {
  const { postId, mediaIds } = event;
  try {
    const mediaToDelete = await Media.find({ _id: { $in: mediaIds } });

    for (const media of mediaToDelete) {
      await deleteMediaFromCloudinary(media.publicId);
      await Media.findByIdAndDelete(media._id);

      logger.info(`Deleted medua ${media._id} associated with this deleted post ${postId}`);
    }

    logger.info(`Processed deletion of media for post id ${postId}`);
  } catch (e) {
    logger.error(e, "Error occured while media deletion");
  }
};
