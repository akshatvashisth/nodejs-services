import mongoose, { Document, Schema } from "mongoose";

export interface ISearch extends Document {
  postId: string;
  userId: string;
  content: string;
  createdAt: Date;
}

const searchPostSchema = new Schema<ISearch>(
  {
    postId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

searchPostSchema.index({ content: "text" });
searchPostSchema.index({ createdAt: -1 });

const Search = mongoose.model<ISearch>("Search", searchPostSchema);
export default Search;
