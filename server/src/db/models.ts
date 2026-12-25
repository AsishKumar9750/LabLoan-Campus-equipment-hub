import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';

const departmentSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    building: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: 'departments' },
);

const labSchema = new Schema(
  {
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    name: { type: String, required: true, trim: true },
    roomNumber: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: 'labs' },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'technician', 'admin'], default: 'student', required: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    studentId: { type: String, default: null },
  },
  { timestamps: true, collection: 'users' },
);

const equipmentSchema = new Schema(
  {
    labId: { type: Schema.Types.ObjectId, ref: 'Lab', required: true, index: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    assetTag: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Microcontroller', 'Sensor', 'Camera', 'Optics', 'Robotics', 'Test Gear', 'Other'],
      required: true,
      index: true,
    },
    model: { type: String, required: true, trim: true },
    serialNumber: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['available', 'maintenance', 'retired'],
      default: 'available',
      required: true,
      index: true,
    },
    condition: {
      type: String,
      enum: ['excellent', 'good', 'minor_wear', 'damaged', 'lost'],
      default: 'good',
      required: true,
    },
    imageUrl: { type: String, default: null },
  },
  { timestamps: true, collection: 'equipment' },
);

const bookingSchema = new Schema(
  {
    equipmentId: { type: Schema.Types.ObjectId, ref: 'Equipment', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, required: true, trim: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'checked_out', 'returned', 'cancelled'],
      default: 'pending',
      required: true,
    },
    approvedAt: { type: Date, default: null },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    approvalNotes: { type: String, default: null },
    rejectedAt: { type: Date, default: null },
    rejectedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    rejectionReason: { type: String, default: null },
    checkedOutAt: { type: Date, default: null },
    checkedOutBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    returnedAt: { type: Date, default: null },
    returnedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    returnCondition: { type: String, default: null },
    returnNotes: { type: String, default: null },
    reissueCount: { type: Number, default: 0 },
    lastReissuedAt: { type: Date, default: null },
    lastReissuedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reissueNotes: { type: String, default: null },
  },
  { timestamps: true, collection: 'bookings' },
);

bookingSchema.index({ equipmentId: 1, status: 1, startTime: 1, endTime: 1 });

const damageReportSchema = new Schema(
  {
    equipmentId: { type: Schema.Types.ObjectId, ref: 'Equipment', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    severity: { type: String, enum: ['minor', 'moderate', 'severe', 'lost'], required: true },
    description: { type: String, required: true, trim: true },
    status: { type: String, enum: ['open', 'in_repair', 'resolved'], default: 'open', required: true, index: true },
    resolutionNotes: { type: String, default: null },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'damage_reports' },
);

export type DepartmentDoc = InferSchemaType<typeof departmentSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date };
export type LabDoc = InferSchemaType<typeof labSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date };
export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date };
export type EquipmentDoc = InferSchemaType<typeof equipmentSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date };
export type BookingDoc = InferSchemaType<typeof bookingSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date };
export type DamageReportDoc = InferSchemaType<typeof damageReportSchema> & { _id: mongoose.Types.ObjectId; createdAt: Date; updatedAt: Date };

export const Department: Model<DepartmentDoc> =
  (mongoose.models.Department as Model<DepartmentDoc>) ||
  mongoose.model<DepartmentDoc>('Department', departmentSchema);
export const Lab: Model<LabDoc> =
  (mongoose.models.Lab as Model<LabDoc>) || mongoose.model<LabDoc>('Lab', labSchema);
export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) || mongoose.model<UserDoc>('User', userSchema);
export const Equipment: Model<EquipmentDoc> =
  (mongoose.models.Equipment as Model<EquipmentDoc>) ||
  mongoose.model<EquipmentDoc>('Equipment', equipmentSchema);
export const Booking: Model<BookingDoc> =
  (mongoose.models.Booking as Model<BookingDoc>) ||
  mongoose.model<BookingDoc>('Booking', bookingSchema);
export const DamageReport: Model<DamageReportDoc> =
  (mongoose.models.DamageReport as Model<DamageReportDoc>) ||
  mongoose.model<DamageReportDoc>('DamageReport', damageReportSchema);
