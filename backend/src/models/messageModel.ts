import mongoose, { Schema, Document, Types } from "mongoose";

export interface IMessage extends Document {
  chatId: Types.ObjectId;
  senderId: Types.ObjectId;
  content: string;
  clientId?: string;
}

const messageSchema = new Schema<IMessage>(
  {
    chatId: { type: Schema.Types.ObjectId, ref: "Chat", required: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 4000 },
    // Set by the client so a retried send can't create a duplicate.
    clientId: { type: String },
  },
  { timestamps: true }
);

messageSchema.index({ chatId: 1, _id: -1 });
messageSchema.index(
  { senderId: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: "string" } } }
);

export default mongoose.model<IMessage>("Message", messageSchema);
