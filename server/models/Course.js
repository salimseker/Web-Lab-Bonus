import mongoose from 'mongoose';
import toJSON from './toJSON.js';

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must have at least 2 characters'],
      maxlength: [80, 'Name can have at most 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Code is required'],
      trim: true,
      uppercase: true,
      // Not a validator: this creates a unique index in the database.
      unique: true,
    },
  },
  { timestamps: true, toJSON },
);

export default mongoose.model('Course', courseSchema);
