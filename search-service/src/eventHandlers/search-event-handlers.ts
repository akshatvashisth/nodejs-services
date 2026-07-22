import Search from "../models/Search";
import logger from "../utils/logger";

export async function handlePostCreated(event: any) {
  try {
    const newSearchPost = new Search({
      postId: event.postId,
      userId: event.userId,
      content: event.content,
      createdAt: event.createdAt,
    });

    await newSearchPost.save();
    logger.info(`Search post created: ${event.postId}, ${newSearchPost._id.toString()}`);
  } catch (e) {
    logger.error(e, "Error handling post creation event");
  }
}

export async function handlePostDeleted(event: any) {
  try {
    await Search.findOneAndDelete({ postId: event.postId });
    logger.info(`Search post deleted: ${event.postId}`);
  } catch (error) {
    logger.error(error, "Error handling post deletion event");
  }
}
