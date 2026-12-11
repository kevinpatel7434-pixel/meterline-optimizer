import mongoose, { Schema, model, models } from 'mongoose';

declare const process: { env: Record<string, string | undefined> };

const MONGO_URI = process.env.MONGO_URI?.trim() || '';

type MongooseCache = {
    conn: typeof mongoose | null;
    promise: ReturnType<typeof mongoose.connect> | null;
};

const globalWithMongoose = global as typeof global & { mongoose?: MongooseCache };
const cached: MongooseCache = globalWithMongoose.mongoose ?? {
    conn: null,
    promise: null,
};
globalWithMongoose.mongoose = cached;

export async function connectDB() {
    if (!MONGO_URI) throw new Error('MONGO_URI is missing in environment variables');
    if (cached.conn) return cached.conn;
    if (!cached.promise) {
        cached.promise = mongoose.connect(MONGO_URI, { bufferCommands: false });
    }

    try {
        cached.conn = await cached.promise;
        return cached.conn;
    } catch (error) {
        cached.promise = null;
        throw error;
    }
}

const ReportSchema = new Schema({
    email: { type: String, required: true },
    role: { type: String, default: '' },
    companyName: { type: String, default: '' },
    workloads: { type: Array, required: true },
    results: { type: Object, required: true },
    createdAt: { type: Date, default: Date.now },
});

export const Report = models.Report || model('Report', ReportSchema);
