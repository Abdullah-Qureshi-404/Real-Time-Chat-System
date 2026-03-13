import mongoose,{Schema,Document} from "mongoose"

export interface IUser extends Document {
     name: string;
  email: string;
  password: string;
  role: string;
}

const userSchema = new Schema<IUser>(
    {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["admin", "user"], 
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;