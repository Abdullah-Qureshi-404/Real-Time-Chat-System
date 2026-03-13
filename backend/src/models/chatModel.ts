import mongoose, { Schema, Document } from "mongoose";

import { IUser } from "./userModel";


export interface IChat extends Document {
  participants: IUser["_id"][];
  lastMessage?: Schema.Types.ObjectId;
}

const chatSchema = new Schema<IChat>(
  {
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },
  },
  { timestamps: true }
);

const Chat = mongoose.model<IChat>("Chat", chatSchema);
export default Chat;
