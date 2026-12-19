import mongoose from 'mongoose';

// Lightweight counter collection so complaint IDs stay unique even after deletions or restarts.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

export const generateComplaintId = async () => {
  const year = new Date().getFullYear();
  const key = `complaint_${year}`;

  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `CC-${year}-${String(counter.seq).padStart(4, '0')}`;
};
