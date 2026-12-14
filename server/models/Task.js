import mongoose from 'mongoose';
import toJSON from './toJSON.js';

export const TASK_STATUSES = ['todo', 'doing', 'done'];

const taskSchema = new mongoose.Schema(
  {
    // "required" also refuses an empty string, so the minimum length is 1.
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title can have at most 120 characters'],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    // "required" is needed because "enum" alone accepts null.
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: TASK_STATUSES,
        message: `Status must be one of: ${TASK_STATUSES.join(', ')}`,
      },
      default: 'todo',
    },
    dueDate: Date,
  },
  { timestamps: true, toJSON },
);

export default mongoose.model('Task', taskSchema);
