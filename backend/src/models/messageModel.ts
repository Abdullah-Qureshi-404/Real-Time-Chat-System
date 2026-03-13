import mongoose, { Schema, Document } from "mongoose";
import { IUser } from "./userModel";
import { IChat } from "./chatModel";

export interface IMessage extends Document {
  chatId: IChat["_id"];
  senderId: IUser["_id"];
  seen: boolean;
  content: string;
}

const messageSchema = new Schema<IMessage>(
  {
    chatId: {
      type: Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    seen: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);
const Message = mongoose.model<IMessage>("Message", messageSchema);

export default Message;
