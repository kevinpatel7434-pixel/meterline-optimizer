import mongoose from 'mongoose';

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

const ReportSchema = new mongoose.Schema({
    email: { type: String, select: false },
    role: { type: String, select: false },
    companyName: { type: String, select: false },
    workloads: { type: Array, select: false },
    results: { type: Object, select: false },
    publicReport: { type: Object, required: true },
    createdAt: { type: Date, default: Date.now },
});

export const Report = mongoose.models.Report || mongoose.model('Report', ReportSchema);

const PriceAlertSchema = new mongoose.Schema({
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    stack: {
        type: [{
            provider: { type: String, required: true },
            model: { type: String, required: true },
        }],
        required: true,
    },
    createdAt: { type: Date, default: Date.now },
});

export const PriceAlert =
    mongoose.models.PriceAlert || mongoose.model('PriceAlert', PriceAlertSchema);
