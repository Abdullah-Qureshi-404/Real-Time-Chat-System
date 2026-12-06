import mongoose, { Schema, Document, Types } from "mongoose";

export interface IChat extends Document {
  participants: Types.ObjectId[];
  lastMessage?: Types.ObjectId;
  pairKey?: string;
}

const chatSchema = new Schema<IChat>(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
    lastMessage: { type: Schema.Types.ObjectId, ref: "Message" },
    // Sorted "<userA>:<userB>" so the same two people can only ever have one chat.
    pairKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1, updatedAt: -1 });

export default mongoose.model<IChat>("Chat", chatSchema);
